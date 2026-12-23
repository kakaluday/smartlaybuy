import {
  confirmMitPaymentIntent,
  createPaymentIntent,
  extractConsentAndMethod,
  getAirwallexToken,
  listPaymentIntentsByMerchantOrderId,
  retrievePaymentConsent,
  retrievePaymentIntent,
} from "@/lib/airwallex";
import {
  addOneWeek,
  formatChargeError,
  isPausedChargeError,
  MAX_CHARGE_ATTEMPTS,
  merchantOrderIdForWeek,
  nextCronRetryAt,
  parseChargeAttempt,
  usableSavedMethod,
  wasMerchantAlerted,
  weeklyChargeRequestId,
  weekIndexFor,
} from "@/lib/billing-schedule";
import { isBuyNowContract } from "@/lib/buy-now";
import { prisma } from "@/lib/db";
import { sendChargePausedAlert, sendPaymentConfirmationEmails } from "@/lib/order-emails";

export { addOneWeek };

function amountCentsFromIntent(intent: Record<string, unknown>) {
  const amount = intent.amount;
  if (typeof amount === "number" && Number.isFinite(amount)) {
    return Math.round(amount * 100);
  }
  return null;
}

async function resolvePaymentMethodId(
  consentId: string | null,
  methodId: string | null,
  token: string,
  baseUrl: string,
) {
  if (methodId) return { methodId, methodType: "card" };
  if (!consentId) return { methodId: null, methodType: "card" };

  try {
    const consent = await retrievePaymentConsent({ token, baseUrl, consentId });
    const usable = usableSavedMethod({ consent });
    if (usable.ok) return { methodId: usable.methodId, methodType: usable.methodType };
  } catch {
    /* consent may not expose PM yet */
  }
  return { methodId: null, methodType: "card" };
}

/** Mark a PaymentIntent as paid on the matching LaybuyContract (idempotent). */
export async function applySucceededPaymentIntent(intent: Record<string, unknown>) {
  const intentId = typeof intent.id === "string" ? intent.id : null;
  if (!intentId) return { ok: false as const, reason: "missing_intent_id" };

  const status = String(intent.status || "").toUpperCase();
  if (status !== "SUCCEEDED") {
    return { ok: false as const, reason: `status_${status || "unknown"}` };
  }

  const { consentId, methodId: extractedMethodId } = extractConsentAndMethod(intent);
  const amountCents =
    amountCentsFromIntent(intent) ??
    (typeof (intent.metadata as { weekly_cents?: string } | undefined)?.weekly_cents === "string"
      ? Number((intent.metadata as { weekly_cents: string }).weekly_cents)
      : null);

  const metadata = (intent.metadata || {}) as Record<string, string>;
  const merchantOrderId =
    (typeof intent.merchant_order_id === "string" && intent.merchant_order_id) ||
    metadata.order_number ||
    null;
  const baseOrderNumber = merchantOrderId?.includes("-W")
    ? merchantOrderId.replace(/-W\d+$/, "")
    : merchantOrderId;

  let payment = await prisma.payment.findFirst({
    where: { airwallexPaymentIntentId: intentId },
    include: { contract: true },
  });

  if (!payment && baseOrderNumber) {
    const contract = await prisma.laybuyContract.findUnique({ where: { orderNumber: baseOrderNumber } });
    if (contract) {
      payment = await prisma.payment.create({
        data: {
          contractId: contract.id,
          amountCents: amountCents ?? contract.weeklyCents,
          currency: "NZD",
          status: "pending",
          airwallexPaymentIntentId: intentId,
        },
        include: { contract: true },
      });
    }
  }

  if (!payment) {
    return { ok: false as const, reason: "payment_not_found" };
  }

  if (payment.status === "succeeded") {
    return { ok: true as const, alreadyProcessed: true, paidOff: payment.contract.status === "paid_off" };
  }

  const { token, baseUrl } = await getAirwallexToken();
  const resolved = await resolvePaymentMethodId(consentId, extractedMethodId, token, baseUrl);

  const credit = amountCents ?? payment.amountCents;

  const claimed = await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "succeeded" } },
      data: { status: "succeeded", amountCents: credit },
    });
    if (updated.count === 0) {
      return { alreadyProcessed: true as const, contract: payment.contract, paidOff: payment.contract.status === "paid_off" };
    }

    const contract = await tx.laybuyContract.findUnique({ where: { id: payment.contractId } });
    if (!contract) {
      throw new Error("Contract missing after payment claim");
    }

    const paidCentsBefore = contract.paidCents;
    const newPaid = Math.min(contract.totalCents, contract.paidCents + credit);
    const buyNow = isBuyNowContract(contract);
    const paidOff = newPaid >= contract.totalCents;

    await tx.laybuyContract.update({
      where: { id: contract.id },
      data: {
        paidCents: newPaid,
        status: paidOff ? "paid_off" : "active",
        airwallexPaymentConsentId: buyNow
          ? contract.airwallexPaymentConsentId
          : consentId || contract.airwallexPaymentConsentId,
        airwallexPaymentMethodId: resolved.methodId || contract.airwallexPaymentMethodId,
        nextChargeAt: paidOff || buyNow ? null : addOneWeek(),
        lastChargeError: null,
      },
    });

    return {
      alreadyProcessed: false as const,
      contract,
      paidOff,
      paidCentsBefore,
      paidCentsAfter: newPaid,
    };
  });

  if (!claimed.alreadyProcessed) {
    await sendPaymentConfirmationEmails({
      contractId: claimed.contract.id,
      intentId,
      paidAmountCents: credit,
      paidCentsBefore: claimed.paidCentsBefore,
      paidCentsAfter: claimed.paidCentsAfter,
    });
  }

  return {
    ok: true as const,
    alreadyProcessed: claimed.alreadyProcessed,
    paidOff: claimed.paidOff,
  };
}

async function pauseContractCharges(opts: {
  contract: {
    id: string;
    orderNumber: string;
    customerEmail: string | null;
    productName: string;
    lastChargeError: string | null;
  };
  attempt: number;
  reason: string;
}) {
  const alreadyAlerted = wasMerchantAlerted(opts.contract.lastChargeError);
  let alerted = alreadyAlerted;
  if (!alreadyAlerted) {
    alerted = await sendChargePausedAlert({
      orderNumber: opts.contract.orderNumber,
      customerEmail: opts.contract.customerEmail,
      productName: opts.contract.productName,
      reason: opts.reason,
      attempt: opts.attempt,
    });
  }

  await prisma.laybuyContract.update({
    where: { id: opts.contract.id },
    data: {
      nextChargeAt: null,
      lastChargeError: formatChargeError({
        attempt: opts.attempt,
        message: opts.reason,
        paused: true,
        alerted,
      }),
    },
  });
}

async function scheduleChargeRetry(opts: {
  contractId: string;
  attempt: number;
  reason: string;
  now?: Date;
}) {
  await prisma.laybuyContract.update({
    where: { id: opts.contractId },
    data: {
      nextChargeAt: nextCronRetryAt(opts.now ?? new Date(), opts.attempt),
      lastChargeError: formatChargeError({ attempt: opts.attempt, message: opts.reason }),
    },
  });
}

async function findReusableWeeklyIntent(opts: {
  token: string;
  baseUrl: string;
  contractId: string;
  merchantOrderId: string;
}) {
  const pending = await prisma.payment.findMany({
    where: {
      contractId: opts.contractId,
      status: "pending",
      airwallexPaymentIntentId: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });

  for (const payment of pending) {
    const intentId = payment.airwallexPaymentIntentId;
    if (!intentId) continue;
    try {
      const intent = await retrievePaymentIntent({ token: opts.token, baseUrl: opts.baseUrl, intentId });
      const merchantOrderId = typeof intent.merchant_order_id === "string" ? intent.merchant_order_id : "";
      if (merchantOrderId && merchantOrderId !== opts.merchantOrderId) continue;
      const status = String(intent.status || "").toUpperCase();
      if (status === "SUCCEEDED" || status === "REQUIRES_PAYMENT_METHOD" || status === "REQUIRES_CUSTOMER_ACTION") {
        return { payment, intent };
      }
    } catch (err) {
      console.error("[billing] retrieve pending intent failed", intentId, err);
    }
  }

  try {
    const listed = await listPaymentIntentsByMerchantOrderId({
      token: opts.token,
      baseUrl: opts.baseUrl,
      merchantOrderId: opts.merchantOrderId,
    });
    const reusable = listed.find((item) => {
      const status = String(item.status || "").toUpperCase();
      return status === "SUCCEEDED" || status === "REQUIRES_PAYMENT_METHOD";
    });
    if (reusable?.id) {
      let payment = pending.find((row) => row.airwallexPaymentIntentId === reusable.id) ?? null;
      if (!payment) {
        payment = await prisma.payment.create({
          data: {
            contractId: opts.contractId,
            amountCents: amountCentsFromIntent(reusable) ?? 0,
            currency: "NZD",
            status: "pending",
            airwallexPaymentIntentId: reusable.id,
          },
        });
      }
      return { payment, intent: reusable };
    }
  } catch (err) {
    console.error("[billing] list intents by merchant order failed", opts.merchantOrderId, err);
  }

  return null;
}

/** Create + confirm a merchant-triggered weekly charge for one contract. */
export async function chargeContractWeekly(contractId: string) {
  const contract = await prisma.laybuyContract.findUnique({ where: { id: contractId } });
  if (!contract) throw new Error("Contract not found");
  if (isBuyNowContract(contract)) {
    await prisma.laybuyContract.update({
      where: { id: contract.id },
      data: {
        nextChargeAt: null,
        ...(contract.paidCents >= contract.totalCents ? { status: "paid_off" } : {}),
      },
    });
    return { skipped: true as const, reason: "buy_now" };
  }
  if (contract.paidCents >= contract.totalCents) {
    await prisma.laybuyContract.update({
      where: { id: contract.id },
      data: { status: "paid_off", nextChargeAt: null },
    });
    return { skipped: true as const, reason: "already_paid_off" };
  }
  if (isPausedChargeError(contract.lastChargeError) && !contract.nextChargeAt) {
    return { skipped: true as const, reason: "paused" };
  }

  const attempt = parseChargeAttempt(contract.lastChargeError) + 1;
  const remaining = contract.totalCents - contract.paidCents;
  const chargeCents = Math.min(contract.weeklyCents, remaining);
  const chargeDollars = chargeCents / 100;
  const weekIndex = weekIndexFor(contract.paidCents, contract.weeklyCents);
  const merchantOrderId = merchantOrderIdForWeek(contract.orderNumber, weekIndex);

  if (!contract.airwallexCustomerId || !contract.airwallexPaymentConsentId) {
    const reason = "Missing Airwallex customer or payment consent on contract";
    await pauseContractCharges({ contract, attempt, reason });
    return { skipped: true as const, reason: "missing_consent" };
  }

  const { token, baseUrl } = await getAirwallexToken();

  let consent: Record<string, unknown>;
  try {
    consent = await retrievePaymentConsent({
      token,
      baseUrl,
      consentId: contract.airwallexPaymentConsentId,
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Could not retrieve payment consent";
    if (attempt >= MAX_CHARGE_ATTEMPTS) {
      await pauseContractCharges({ contract, attempt, reason });
      return { skipped: true as const, reason: "consent_unreadable" };
    }
    await scheduleChargeRetry({ contractId: contract.id, attempt, reason });
    throw err;
  }

  const usable = usableSavedMethod({
    consent,
    storedMethodId: contract.airwallexPaymentMethodId,
  });
  if (!usable.ok) {
    await pauseContractCharges({ contract, attempt, reason: usable.reason });
    return { skipped: true as const, reason: "unusable_consent" };
  }

  if (usable.methodId !== contract.airwallexPaymentMethodId) {
    await prisma.laybuyContract.update({
      where: { id: contract.id },
      data: { airwallexPaymentMethodId: usable.methodId },
    });
  }

  const reusable = await findReusableWeeklyIntent({
    token,
    baseUrl,
    contractId: contract.id,
    merchantOrderId,
  });

  if (reusable && String(reusable.intent.status || "").toUpperCase() === "SUCCEEDED") {
    await applySucceededPaymentIntent(reusable.intent);
    return { ok: true as const, intentId: String(reusable.intent.id), reused: true, status: "SUCCEEDED" };
  }

  let intentId = reusable?.intent.id ? String(reusable.intent.id) : null;
  let paymentId = reusable?.payment.id ?? null;

  if (!intentId) {
    const intent = await createPaymentIntent({
      token,
      baseUrl,
      amount: chargeDollars,
      currency: "NZD",
      customerId: contract.airwallexCustomerId,
      merchantOrderId,
      descriptor: "Smart Laybuy",
      requestId: weeklyChargeRequestId(contract.orderNumber, weekIndex),
      metadata: {
        order_number: contract.orderNumber,
        weekly_cents: String(chargeCents),
        total_cents: String(contract.totalCents),
        week: String(weekIndex),
        customer_email: contract.customerEmail || "",
        mit: "true",
      },
    });
    intentId = intent.id;
    const payment = await prisma.payment.create({
      data: {
        contractId: contract.id,
        amountCents: chargeCents,
        currency: "NZD",
        status: "pending",
        airwallexPaymentIntentId: intent.id,
      },
    });
    paymentId = payment.id;
  }

  try {
    const confirmed = await confirmMitPaymentIntent({
      token,
      baseUrl,
      intentId,
      customerId: contract.airwallexCustomerId,
      paymentConsentId: contract.airwallexPaymentConsentId,
      paymentMethodId: usable.methodId,
      paymentMethodType: usable.methodType,
    });

    const confirmedStatus = String(confirmed.status || "").toUpperCase();
    if (confirmedStatus === "SUCCEEDED") {
      await applySucceededPaymentIntent(confirmed);
      return { ok: true as const, intentId, paymentId, status: confirmedStatus };
    }

    const reason = `Confirm status: ${confirmedStatus}`;
    if (attempt >= MAX_CHARGE_ATTEMPTS) {
      await pauseContractCharges({ contract, attempt, reason });
      return { ok: false as const, intentId, paymentId, status: confirmedStatus, paused: true };
    }
    await scheduleChargeRetry({ contractId: contract.id, attempt, reason });
    return { ok: true as const, intentId, paymentId, status: confirmedStatus };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (attempt >= MAX_CHARGE_ATTEMPTS) {
      await pauseContractCharges({ contract, attempt, reason: message });
    } else {
      await scheduleChargeRetry({ contractId: contract.id, attempt, reason: message });
    }
    throw err;
  }
}

export async function chargeDueContracts(limit = 25) {
  const now = new Date();
  const contracts = (
    await prisma.laybuyContract.findMany({
      where: {
        status: "active",
        nextChargeAt: { lte: now },
      },
      take: limit * 3,
      orderBy: { nextChargeAt: "asc" },
    })
  )
    .filter(
      (c) =>
        c.paidCents < c.totalCents &&
        !isPausedChargeError(c.lastChargeError) &&
        !isBuyNowContract(c),
    )
    .slice(0, limit);

  const results: Array<{ contractId: string; orderNumber: string; ok: boolean; error?: string }> = [];

  for (const contract of contracts) {
    try {
      await chargeContractWeekly(contract.id);
      results.push({ contractId: contract.id, orderNumber: contract.orderNumber, ok: true });
    } catch (err) {
      results.push({
        contractId: contract.id,
        orderNumber: contract.orderNumber,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { processed: results.length, results };
}

/** Sync a pending first payment from Airwallex if webhook hasn't arrived yet. */
export async function syncPaymentIntentById(intentId: string) {
  const { token, baseUrl } = await getAirwallexToken();
  const intent = await retrievePaymentIntent({ token, baseUrl, intentId });
  return applySucceededPaymentIntent(intent);
}
