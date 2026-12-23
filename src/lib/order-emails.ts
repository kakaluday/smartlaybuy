import { appPath } from "@/lib/app-url";
import { generateAgreementPdf } from "@/lib/agreement-pdf";
import { printableAgreementPath, signAgreementToken } from "@/lib/agreement-token";
import { prisma } from "@/lib/db";
import { merchantNotificationEmail, sendEmail, type EmailAttachment } from "@/lib/email";
import { isBuyNowContract } from "@/lib/buy-now";
import { parseApplicationSnapshot } from "@/lib/laybuy-application";
import { money, weeksFor } from "@/lib/money";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export type PaymentEmailKind = "initial" | "weekly" | "buy_now";

export function paymentEmailKind(paidCentsBefore: number, buyNow = false): PaymentEmailKind {
  if (buyNow) return "buy_now";
  return paidCentsBefore <= 0 ? "initial" : "weekly";
}

export async function agreementUrlForCustomer(email: string | null | undefined, orderNumber: string) {
  const application = await prisma.laybuyApplication.findFirst({
    where: { contract: { orderNumber } },
    select: { applicationNumber: true },
  });
  if (application) {
    return appPath(`/account/agreement/order/${encodeURIComponent(orderNumber)}`);
  }
  if (email) {
    const agreement = await prisma.customerAgreement.findFirst({
      where: { customerEmail: email.toLowerCase() },
      orderBy: { createdAt: "desc" },
      select: { agreementNumber: true },
    });
    if (agreement?.agreementNumber) {
      return appPath(`/account/agreement/${encodeURIComponent(agreement.agreementNumber)}`);
    }
  }
  return appPath(`/account?order=${encodeURIComponent(orderNumber)}`);
}

export function printableAgreementUrl(orderNumber: string) {
  const token = signAgreementToken(orderNumber);
  return appPath(printableAgreementPath(orderNumber, token));
}

export function agreementPdfFilename(orderNumber: string) {
  return `SmartLaybuy-Agreement-${orderNumber}.pdf`;
}

export function buildMerchantPaymentEmail(opts: {
  kind: PaymentEmailKind;
  orderNumber: string;
  customerEmail: string;
  productName: string;
  paidAmountCents: number;
  totalCents: number;
  weeklyCents: number;
  totalWeeks: number;
  intentId: string;
  paidAt: Date;
  applicationNumber?: string;
  agreementUrl?: string;
  contentHash?: string;
}) {
  const title =
    opts.kind === "buy_now"
      ? `New Smart Laybuy Buy Now order ${opts.orderNumber}`
      : opts.kind === "initial"
        ? `New Smart Laybuy order ${opts.orderNumber}`
        : `Weekly payment received for ${opts.orderNumber}`;
  const scheduleLine =
    opts.kind === "buy_now"
      ? `<li>Payment: Full one-time payment of ${escapeHtml(money(opts.paidAmountCents))}</li>`
      : `<li>Weekly amount: ${escapeHtml(money(opts.weeklyCents))} × ${opts.totalWeeks} weeks</li>`;
  const applicationLines =
    opts.kind === "initial" && opts.applicationNumber
      ? `<li>Application: ${escapeHtml(opts.applicationNumber)}</li>
      ${opts.contentHash ? `<li>SHA-256: ${escapeHtml(opts.contentHash)}</li>` : ""}
      ${opts.agreementUrl ? `<li><a href="${escapeHtml(opts.agreementUrl)}">Open admin / printable agreement</a></li>` : ""}`
      : "";
  const html = `
    <p>${escapeHtml(title)}</p>
    <ul>
      <li>Order: ${escapeHtml(opts.orderNumber)}</li>
      <li>Customer email: ${escapeHtml(opts.customerEmail || "unknown")}</li>
      <li>Product(s): ${escapeHtml(opts.productName)}</li>
      <li>Paid amount: ${escapeHtml(money(opts.paidAmountCents))}</li>
      <li>Total order price: ${escapeHtml(money(opts.totalCents))}</li>
      ${scheduleLine}
      ${applicationLines}
      <li>Airwallex PaymentIntent: ${escapeHtml(opts.intentId)}</li>
      <li>Timestamp: ${escapeHtml(opts.paidAt.toISOString())}</li>
    </ul>
  `;
  return { subject: title, html };
}

export function buildCustomerPaymentEmail(opts: {
  kind: PaymentEmailKind;
  orderNumber: string;
  customerName: string;
  productName: string;
  paidAmountCents: number;
  totalCents: number;
  weeklyCents: number;
  totalWeeks: number;
  paidCents: number;
  agreementUrl: string;
  applicationNumber?: string;
  printableUrl?: string;
  idNumberMasked?: string;
}) {
  const title =
    opts.kind === "buy_now"
      ? `Your Smart Laybuy Buy Now order ${opts.orderNumber} is confirmed`
      : opts.kind === "initial"
        ? `Your Smart Laybuy order ${opts.orderNumber} is confirmed`
        : `Weekly payment received for order ${opts.orderNumber}`;
  const intro =
    opts.kind === "buy_now"
      ? "Thanks — your full one-time payment is confirmed. This Buy Now order is paid in full."
      : opts.kind === "initial"
        ? "Thanks — your first weekly payment is confirmed. Your laybuy application and sale agreement are attached as a PDF."
        : "Thanks — your weekly Smart Laybuy payment was received.";
  const scheduleLine =
    opts.kind === "buy_now"
      ? `<li>Payment: Full one-time payment. Paid in full.</li>`
      : `<li>Weekly schedule: ${escapeHtml(money(opts.weeklyCents))} per week for ${opts.totalWeeks} weeks</li>`;
  const applicationLines =
    opts.kind === "initial" && opts.applicationNumber
      ? `<li>Application: ${escapeHtml(opts.applicationNumber)}</li>
      ${opts.idNumberMasked ? `<li>ID number: ${escapeHtml(opts.idNumberMasked)}</li>` : ""}`
      : "";
  const printable = opts.printableUrl
    ? `<p><a href="${escapeHtml(opts.printableUrl)}">Print or save your agreement</a></p>`
    : "";
  const html = `
    <p>Kia ora ${escapeHtml(opts.customerName || "there")},</p>
    <p>${intro}</p>
    <ul>
      <li>Order: ${escapeHtml(opts.orderNumber)}</li>
      <li>Items: ${escapeHtml(opts.productName)}</li>
      <li>Paid amount: ${escapeHtml(money(opts.paidAmountCents))}</li>
      <li>Paid to date: ${escapeHtml(money(opts.paidCents))} of ${escapeHtml(money(opts.totalCents))}</li>
      ${scheduleLine}
      ${applicationLines}
    </ul>
    <p><a href="${escapeHtml(opts.agreementUrl)}">View your agreement</a></p>
    ${printable}
  `;
  return { subject: title, html };
}

export async function buildLaybuyAgreementEmailPayloads(opts: {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  paidAmountCents: number;
  totalCents: number;
  weeklyCents: number;
  totalWeeks: number;
  paidCents: number;
  intentId: string;
  paidAt: Date;
  snapshotJson: string;
  contentHash: string;
  applicationNumber: string;
}) {
  const snapshot = parseApplicationSnapshot(opts.snapshotJson);
  const pdf = await generateAgreementPdf(snapshot, opts.contentHash);
  const attachments: EmailAttachment[] = [
    { filename: agreementPdfFilename(opts.orderNumber), content: pdf },
  ];
  const printableUrl = printableAgreementUrl(opts.orderNumber);
  const accountUrl = appPath(`/account/agreement/order/${encodeURIComponent(opts.orderNumber)}`);
  const adminUrl = appPath(`/admin/applications/${encodeURIComponent(opts.orderNumber)}`);

  const customer = buildCustomerPaymentEmail({
    kind: "initial",
    orderNumber: opts.orderNumber,
    customerName: opts.customerName,
    productName: opts.productName,
    paidAmountCents: opts.paidAmountCents,
    totalCents: opts.totalCents,
    weeklyCents: opts.weeklyCents,
    totalWeeks: opts.totalWeeks,
    paidCents: opts.paidCents,
    agreementUrl: accountUrl,
    applicationNumber: opts.applicationNumber,
    printableUrl,
    idNumberMasked: snapshot.customer.idNumberMasked,
  });

  const merchant = buildMerchantPaymentEmail({
    kind: "initial",
    orderNumber: opts.orderNumber,
    customerEmail: opts.customerEmail,
    productName: opts.productName,
    paidAmountCents: opts.paidAmountCents,
    totalCents: opts.totalCents,
    weeklyCents: opts.weeklyCents,
    totalWeeks: opts.totalWeeks,
    intentId: opts.intentId,
    paidAt: opts.paidAt,
    applicationNumber: opts.applicationNumber,
    agreementUrl: adminUrl,
    contentHash: opts.contentHash,
  });

  return {
    customer: { ...customer, attachments, to: opts.customerEmail },
    merchant: { ...merchant, attachments, to: merchantNotificationEmail() },
    pdf,
  };
}

export function buildChargeAlertEmail(opts: {
  orderNumber: string;
  customerEmail: string;
  productName: string;
  reason: string;
  attempt: number;
}) {
  const subject = `Smart Laybuy weekly charge paused for ${opts.orderNumber}`;
  const html = `
    <p>Weekly charging was paused for order ${escapeHtml(opts.orderNumber)} after repeated failures or a missing saved card consent.</p>
    <ul>
      <li>Customer email: ${escapeHtml(opts.customerEmail || "unknown")}</li>
      <li>Product(s): ${escapeHtml(opts.productName)}</li>
      <li>Attempts: ${opts.attempt}</li>
      <li>Reason: ${escapeHtml(opts.reason)}</li>
    </ul>
    <p>No further weekly PaymentIntents will be created until the saved consent/payment method is fixed and nextChargeAt is restored.</p>
  `;
  return { subject, html };
}

function emailStatusFromResult(result: { ok: boolean; skipped?: boolean; error?: string }) {
  if (!result.ok) return { status: "failed", emailedAt: null as Date | null, error: result.error || "send failed", id: null as string | null };
  if (result.skipped) return { status: "skipped", emailedAt: null as Date | null, error: null as string | null, id: null as string | null };
  return { status: "sent", emailedAt: new Date(), error: null as string | null, id: "id" in result ? (result as { id?: string }).id ?? null : null };
}

/** Never throws — payment success must not depend on email delivery. */
export async function sendPaymentConfirmationEmails(opts: {
  contractId: string;
  intentId: string;
  paidAmountCents: number;
  paidCentsBefore: number;
  paidCentsAfter: number;
}) {
  try {
    const contract = await prisma.laybuyContract.findUnique({
      where: { id: opts.contractId },
      include: { application: true },
    });
    if (!contract) {
      console.error("[email] payment confirmation skipped — contract missing", opts.contractId);
      return;
    }

    const kind = paymentEmailKind(opts.paidCentsBefore, isBuyNowContract(contract));
    const totalWeeks = weeksFor(contract.totalCents, contract.weeklyCents);
    const paidAt = new Date();
    const application = contract.application;

    if (kind === "initial" && application) {
      await sendLaybuyApplicationEmails({
        applicationId: application.id,
        orderNumber: contract.orderNumber,
        customerName: contract.customerName || application.fullName,
        customerEmail: contract.customerEmail || application.email,
        productName: contract.productName,
        paidAmountCents: opts.paidAmountCents,
        totalCents: contract.totalCents,
        weeklyCents: contract.weeklyCents,
        totalWeeks,
        paidCents: opts.paidCentsAfter,
        intentId: opts.intentId,
        paidAt,
        snapshotJson: application.snapshotJson,
        contentHash: application.contentHash,
        applicationNumber: application.applicationNumber,
        customerAlreadySent: application.customerEmailStatus === "sent",
        merchantAlreadySent: application.merchantEmailStatus === "sent",
      });
      return;
    }

    const merchant = buildMerchantPaymentEmail({
      kind,
      orderNumber: contract.orderNumber,
      customerEmail: contract.customerEmail || "",
      productName: contract.productName,
      paidAmountCents: opts.paidAmountCents,
      totalCents: contract.totalCents,
      weeklyCents: contract.weeklyCents,
      totalWeeks,
      intentId: opts.intentId,
      paidAt,
    });
    const merchantResult = await sendEmail({
      to: merchantNotificationEmail(),
      subject: merchant.subject,
      html: merchant.html,
    });
    if (!merchantResult.ok) {
      console.error("[email] merchant payment notification failed", merchantResult.error);
    }

    if (contract.customerEmail) {
      const agreementUrl = await agreementUrlForCustomer(contract.customerEmail, contract.orderNumber);
      const customer = buildCustomerPaymentEmail({
        kind,
        orderNumber: contract.orderNumber,
        customerName: contract.customerName || "",
        productName: contract.productName,
        paidAmountCents: opts.paidAmountCents,
        totalCents: contract.totalCents,
        weeklyCents: contract.weeklyCents,
        totalWeeks,
        paidCents: opts.paidCentsAfter,
        agreementUrl,
      });
      const customerResult = await sendEmail({
        to: contract.customerEmail,
        subject: customer.subject,
        html: customer.html,
      });
      if (!customerResult.ok) {
        console.error("[email] customer payment confirmation failed", customerResult.error);
      }
    } else {
      console.warn("[email] customer payment confirmation skipped — no customer email", contract.orderNumber);
    }
  } catch (err) {
    console.error("[email] payment confirmation crashed", err);
  }
}

async function sendLaybuyApplicationEmails(opts: {
  applicationId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  paidAmountCents: number;
  totalCents: number;
  weeklyCents: number;
  totalWeeks: number;
  paidCents: number;
  intentId: string;
  paidAt: Date;
  snapshotJson: string;
  contentHash: string;
  applicationNumber: string;
  customerAlreadySent: boolean;
  merchantAlreadySent: boolean;
}) {
  const payloads = await buildLaybuyAgreementEmailPayloads(opts);

  if (!opts.merchantAlreadySent) {
    const merchantResult = await sendEmail({
      to: payloads.merchant.to,
      subject: payloads.merchant.subject,
      html: payloads.merchant.html,
      attachments: payloads.merchant.attachments,
    });
    const tracked = emailStatusFromResult(merchantResult);
    await prisma.laybuyApplication.update({
      where: { id: opts.applicationId },
      data: {
        merchantEmailStatus: tracked.status,
        merchantEmailError: tracked.error,
        merchantEmailedAt: tracked.emailedAt,
        merchantResendId: merchantResult.ok ? merchantResult.id ?? null : null,
      },
    });
    if (!merchantResult.ok) {
      console.error("[email] merchant laybuy agreement email failed", merchantResult.error);
    }
  }

  if (!opts.customerEmail) {
    console.warn("[email] customer laybuy agreement email skipped — no customer email", opts.orderNumber);
    return;
  }

  if (!opts.customerAlreadySent) {
    const customerResult = await sendEmail({
      to: opts.customerEmail,
      subject: payloads.customer.subject,
      html: payloads.customer.html,
      attachments: payloads.customer.attachments,
    });
    const tracked = emailStatusFromResult(customerResult);
    await prisma.laybuyApplication.update({
      where: { id: opts.applicationId },
      data: {
        customerEmailStatus: tracked.status,
        customerEmailError: tracked.error,
        customerEmailedAt: tracked.emailedAt,
        customerResendId: customerResult.ok ? customerResult.id ?? null : null,
      },
    });
    if (!customerResult.ok) {
      console.error("[email] customer laybuy agreement email failed", customerResult.error);
    }
  }
}

export async function sendChargePausedAlert(opts: {
  orderNumber: string;
  customerEmail: string | null;
  productName: string;
  reason: string;
  attempt: number;
}) {
  try {
    const alert = buildChargeAlertEmail({
      orderNumber: opts.orderNumber,
      customerEmail: opts.customerEmail || "",
      productName: opts.productName,
      reason: opts.reason,
      attempt: opts.attempt,
    });
    const result = await sendEmail({
      to: merchantNotificationEmail(),
      subject: alert.subject,
      html: alert.html,
    });
    if (!result.ok) {
      console.error("[email] merchant charge-pause alert failed", result.error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] merchant charge-pause alert crashed", err);
    return false;
  }
}
