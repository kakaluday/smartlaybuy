import {
  confirmMitPaymentIntent,
  createPaymentIntent,
  extractConsentAndMethod,
  getAirwallexToken,
  retrievePaymentConsent,
  retrievePaymentIntent,
} from "@/lib/airwallex";
import { prisma } from "@/lib/db";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function addOneWeek(from = new Date()) {
  return new Date(from.getTime() + WEEK_MS);
}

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
    const pm = consent.payment_method as { id?: string; type?: string } | string | undefined;
    if (typeof pm === "string") return { methodId: pm, methodType: "card" };
    if (pm?.id) return { methodId: pm.id, methodType: pm.type || "card" };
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
    return { ok: true as const, alreadyProcessed: true, contractId: payment.contractId };
  }

  const { token, baseUrl } = await getAirwallexToken();
  const resolved = await resolvePaymentMethodId(consentId, extractedMethodId, token, baseUrl);

  const credit = amountCents ?? payment.amountCents;
  const contract = payment.contract;
  const newPaid = Math.min(contract.totalCents, contract.paidCents + credit);
  const paidOff = newPaid >= contract.totalCents;

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: { status: "succeeded", amountCents: credit },
    }),
    prisma.laybuyContract.update({
      where: { id: contract.id },
      data: {
        paidCents: newPaid,
        status: paidOff ? "paid_off" : "active",
        airwallexPaymentConsentId: consentId || contract.airwallexPaymentConsentId,
        airwallexPaymentMethodId: resolved.methodId || contract.airwallexPaymentMethodId,
        nextChargeAt: paidOff ? null : addOneWeek(),
        lastChargeError: null,
      },
    }),
  ]);

  return { ok: true as const, alreadyProcessed: false, contractId: contract.id, paidOff };
}

/** Create + confirm a merchant-triggered weekly charge for one contract. */
export async function chargeContractWeekly(contractId: string) {
  const contract = await prisma.laybuyContract.findUnique({ where: { id: contractId } });
  if (!contract) throw new Error("Contract not found");
  if (contract.paidCents >= contract.totalCents) {
    await prisma.laybuyContract.update({
      where: { id: contract.id },
      data: { status: "paid_off", nextChargeAt: null },
    });
    return { skipped: true as const, reason: "already_paid_off" };
  }
  if (!contract.airwallexCustomerId || !contract.airwallexPaymentConsentId || !contract.airwallexPaymentMethodId) {
    throw new Error("Missing Airwallex customer, consent, or payment method on contract");
  }

  const remaining = contract.totalCents - contract.paidCents;
  const chargeCents = Math.min(contract.weeklyCents, remaining);
  const chargeDollars = chargeCents / 100;
  const weekIndex = Math.floor(contract.paidCents / contract.weeklyCents) + 1;
  const merchantOrderId = `${contract.orderNumber}-W${weekIndex}`;

  const { token, baseUrl } = await getAirwallexToken();

  const intent = await createPaymentIntent({
    token,
    baseUrl,
    amount: chargeDollars,
    currency: "NZD",
    customerId: contract.airwallexCustomerId,
    merchantOrderId,
    descriptor: "Smart Laybuy",
    metadata: {
      order_number: contract.orderNumber,
      weekly_cents: String(chargeCents),
      total_cents: String(contract.totalCents),
      week: String(weekIndex),
      customer_email: contract.customerEmail || "",
      mit: "true",
    },
  });

  const payment = await prisma.payment.create({
    data: {
      contractId: contract.id,
      amountCents: chargeCents,
      currency: "NZD",
      status: "pending",
      airwallexPaymentIntentId: intent.id,
    },
  });

  try {
    const confirmed = await confirmMitPaymentIntent({
      token,
      baseUrl,
      intentId: intent.id,
      customerId: contract.airwallexCustomerId,
      paymentConsentId: contract.airwallexPaymentConsentId,
      paymentMethodId: contract.airwallexPaymentMethodId,
    });

    const confirmedStatus = String(confirmed.status || "").toUpperCase();
    if (confirmedStatus === "SUCCEEDED") {
      await applySucceededPaymentIntent(confirmed);
      return { ok: true as const, intentId: intent.id, paymentId: payment.id, status: confirmedStatus };
    }

    // Pending / requires action — webhook will finalize; push next attempt a day out to avoid hammering
    await prisma.laybuyContract.update({
      where: { id: contract.id },
      data: {
        nextChargeAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        lastChargeError: `Confirm status: ${confirmedStatus}`,
      },
    });
    return { ok: true as const, intentId: intent.id, paymentId: payment.id, status: confirmedStatus };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.laybuyContract.update({
      where: { id: contract.id },
      data: {
        lastChargeError: message.slice(0, 2000),
        // Retry tomorrow so one soft decline doesn't block forever
        nextChargeAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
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
        airwallexCustomerId: { not: null },
        airwallexPaymentConsentId: { not: null },
        airwallexPaymentMethodId: { not: null },
      },
      take: limit * 3,
      orderBy: { nextChargeAt: "asc" },
    })
  )
    .filter((c) => c.paidCents < c.totalCents)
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
