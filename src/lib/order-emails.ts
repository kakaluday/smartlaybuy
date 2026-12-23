import { appPath } from "@/lib/app-url";
import { prisma } from "@/lib/db";
import { merchantNotificationEmail, sendEmail } from "@/lib/email";
import { isBuyNowContract } from "@/lib/buy-now";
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
  const html = `
    <p>${escapeHtml(title)}</p>
    <ul>
      <li>Order: ${escapeHtml(opts.orderNumber)}</li>
      <li>Customer email: ${escapeHtml(opts.customerEmail || "unknown")}</li>
      <li>Product(s): ${escapeHtml(opts.productName)}</li>
      <li>Paid amount: ${escapeHtml(money(opts.paidAmountCents))}</li>
      <li>Total order price: ${escapeHtml(money(opts.totalCents))}</li>
      ${scheduleLine}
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
        ? "Thanks — your first weekly payment is confirmed."
        : "Thanks — your weekly Smart Laybuy payment was received.";
  const scheduleLine =
    opts.kind === "buy_now"
      ? `<li>Payment: Full one-time payment. Paid in full.</li>`
      : `<li>Weekly schedule: ${escapeHtml(money(opts.weeklyCents))} per week for ${opts.totalWeeks} weeks</li>`;
  const html = `
    <p>Kia ora ${escapeHtml(opts.customerName || "there")},</p>
    <p>${intro}</p>
    <ul>
      <li>Order: ${escapeHtml(opts.orderNumber)}</li>
      <li>Items: ${escapeHtml(opts.productName)}</li>
      <li>Paid amount: ${escapeHtml(money(opts.paidAmountCents))}</li>
      <li>Paid to date: ${escapeHtml(money(opts.paidCents))} of ${escapeHtml(money(opts.totalCents))}</li>
      ${scheduleLine}
    </ul>
    <p><a href="${escapeHtml(opts.agreementUrl)}">View your agreement</a></p>
  `;
  return { subject: title, html };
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

/** Never throws — payment success must not depend on email delivery. */
export async function sendPaymentConfirmationEmails(opts: {
  contractId: string;
  intentId: string;
  paidAmountCents: number;
  paidCentsBefore: number;
  paidCentsAfter: number;
}) {
  try {
    const contract = await prisma.laybuyContract.findUnique({ where: { id: opts.contractId } });
    if (!contract) {
      console.error("[email] payment confirmation skipped — contract missing", opts.contractId);
      return;
    }

    const kind = paymentEmailKind(opts.paidCentsBefore, isBuyNowContract(contract));
    const totalWeeks = weeksFor(contract.totalCents, contract.weeklyCents);
    const paidAt = new Date();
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
