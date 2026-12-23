import { hashAgreementContent } from "@/lib/agreement-hash";
import { canonicalJson } from "@/lib/canonical-json";
import { buildTermsHtml } from "@/lib/contract-template";
import { maskIdNumber } from "@/lib/id-mask";
import { money } from "@/lib/money";
import { nzDate, nzDateTime } from "@/lib/nz-time";
import { getSupplierDetails, type SupplierDetails } from "@/lib/supplier";
import {
  CANCELLATION_FEE_BASIS,
  CANCELLATION_SUMMARY,
  LAYBUY_CONSENT_TEXT,
  SHIPPING_NOTE,
  TERMS_VERSION,
} from "@/lib/terms";

export type ApplicationItemSnapshot = {
  slug: string;
  name: string;
  qty: number;
  unitPriceCents: number;
  lineCents: number;
};

export type LaybuyApplicationSnapshot = {
  applicationNumber: string;
  orderNumber: string;
  agreementDateNz: string;
  termsVersion: string;
  customer: {
    fullName: string;
    email: string;
    dateOfBirth: string;
    address: string;
    deliveryAddress: string;
    homePhone: string;
    mobilePhone: string;
    idType: string;
    idNumberMasked: string;
  };
  items: ApplicationItemSnapshot[];
  totalCents: number;
  weeklyCents: number;
  totalWeeks: number;
  shippingNote: string;
  supplier: SupplierDetails;
  cancellationSummary: string;
  cancellationFeeBasis: string;
  consentTextSnapshot: string;
  termsAcceptedAtIso: string;
  termsAcceptedAtNz: string;
};

export type BuildApplicationInput = {
  applicationNumber: string;
  orderNumber: string;
  acceptedAt: Date;
  customer: {
    fullName: string;
    email: string;
    dateOfBirth: string;
    address: string;
    deliveryAddress: string;
    homePhone: string;
    mobilePhone: string;
    idType: string;
    idNumber: string;
  };
  items: ApplicationItemSnapshot[];
  totalCents: number;
  weeklyCents: number;
  totalWeeks: number;
};

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function applicationNumberForOrder(orderNumber: string) {
  return `APP-${orderNumber}`;
}

export function buildApplicationSnapshot(input: BuildApplicationInput): LaybuyApplicationSnapshot {
  return {
    applicationNumber: input.applicationNumber,
    orderNumber: input.orderNumber,
    agreementDateNz: nzDate(input.acceptedAt),
    termsVersion: TERMS_VERSION,
    customer: {
      fullName: input.customer.fullName,
      email: input.customer.email,
      dateOfBirth: input.customer.dateOfBirth,
      address: input.customer.address,
      deliveryAddress: input.customer.deliveryAddress,
      homePhone: input.customer.homePhone,
      mobilePhone: input.customer.mobilePhone,
      idType: input.customer.idType,
      idNumberMasked: maskIdNumber(input.customer.idNumber),
    },
    items: input.items,
    totalCents: input.totalCents,
    weeklyCents: input.weeklyCents,
    totalWeeks: input.totalWeeks,
    shippingNote: SHIPPING_NOTE,
    supplier: getSupplierDetails(),
    cancellationSummary: CANCELLATION_SUMMARY,
    cancellationFeeBasis: CANCELLATION_FEE_BASIS,
    consentTextSnapshot: LAYBUY_CONSENT_TEXT,
    termsAcceptedAtIso: input.acceptedAt.toISOString(),
    termsAcceptedAtNz: nzDateTime(input.acceptedAt),
  };
}

export function buildLaybuyApplicationHtml(snapshot: LaybuyApplicationSnapshot, contentHash: string) {
  const supplier = snapshot.supplier;
  const itemRows = snapshot.items
    .map(
      (item) => `<tr>
        <td>${esc(item.name)}</td>
        <td>${esc(item.slug)}</td>
        <td>${item.qty}</td>
        <td>${esc(money(item.unitPriceCents))}</td>
        <td>${esc(money(item.lineCents))}</td>
      </tr>`,
    )
    .join("");

  const gstLine = supplier.gst ? `GST: ${esc(supplier.gst)}` : "";

  return `<!DOCTYPE html>
<html lang="en-NZ">
<head>
<meta charset="utf-8" />
<title>Smartlaybuy Application ${esc(snapshot.applicationNumber)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #12151c; font-size: 12px; line-height: 1.45; max-width: 800px; margin: 0 auto; padding: 24px; }
  h1 { font-size: 18px; margin: 0 0 8px; }
  h2 { font-size: 14px; margin: 24px 0 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #bbb; padding: 6px 8px; vertical-align: top; text-align: left; }
  th { background: #f3efe6; }
  .notice { background: #fff8e6; border: 1px solid #e6d399; padding: 10px 12px; margin: 12px 0; }
  .muted { color: #5c6573; font-size: 11px; }
  .meta { background: #f4f6fb; border: 1px solid #d5dbe6; padding: 10px 12px; margin: 12px 0; }
  ul { padding-left: 18px; }
</style>
</head>
<body>
  <h1>Smart Laybuy Application &amp; Sale Agreement</h1>
  <p class="muted">Layby sale agreement under the Fair Trading Act 1986. This copy is the immutable record issued for this order.</p>

  <div class="meta">
    <strong>Record metadata</strong><br/>
    Application number: <strong>${esc(snapshot.applicationNumber)}</strong><br/>
    Order number: <strong>${esc(snapshot.orderNumber)}</strong><br/>
    Terms version: <strong>${esc(snapshot.termsVersion)}</strong><br/>
    Accepted: <strong>${esc(snapshot.termsAcceptedAtNz)}</strong><br/>
    SHA-256 integrity hash: <strong>${esc(contentHash)}</strong>
  </div>

  <table>
    <tr>
      <th>Supplier</th>
      <td>
        <strong>${esc(supplier.tradingAs)}</strong> (${esc(supplier.legalName)})<br/>
        ${esc(supplier.streetAddress)}<br/>
        Phone: ${esc(supplier.phone)} · Email: ${esc(supplier.email)} · Web: ${esc(supplier.web)}
        ${gstLine ? `<br/>${gstLine}` : ""}
      </td>
    </tr>
  </table>

  <div class="notice">
    <strong>NOTICE TO CUSTOMER: STATEMENT OF RIGHT TO CANCEL</strong>
    <p>${esc(snapshot.cancellationSummary)}</p>
    <p>${esc(snapshot.cancellationFeeBasis)}</p>
  </div>

  <h2>Customer details</h2>
  <table>
    <tr><th>Name</th><td colspan="3">${esc(snapshot.customer.fullName)}</td></tr>
    <tr><th>Email</th><td>${esc(snapshot.customer.email)}</td><th>Date of Birth</th><td>${esc(snapshot.customer.dateOfBirth)}</td></tr>
    <tr><th>Address</th><td colspan="3">${esc(snapshot.customer.address)}</td></tr>
    <tr><th>Delivery Address</th><td colspan="3">${esc(snapshot.customer.deliveryAddress)}</td></tr>
    <tr><th>Home Phone</th><td>${esc(snapshot.customer.homePhone || "—")}</td><th>Mobile</th><td>${esc(snapshot.customer.mobilePhone || "—")}</td></tr>
    <tr><th>Identification</th><td>${esc(snapshot.customer.idType || "—")}</td><th>ID Number</th><td>${esc(snapshot.customer.idNumberMasked)}</td></tr>
  </table>

  <h2>Description of goods</h2>
  <table>
    <tr><th>Item</th><th>SKU / slug</th><th>Qty</th><th>Unit price (incl. GST)</th><th>Line total</th></tr>
    ${itemRows}
  </table>

  <h2>Price and payment schedule</h2>
  <table>
    <tr><th>Total price payable</th><td>${esc(money(snapshot.totalCents))} (merchandise, incl. GST)</td></tr>
    <tr><th>Shipping</th><td>${esc(snapshot.shippingNote)}</td></tr>
    <tr><th>Agreement date</th><td>${esc(snapshot.agreementDateNz)} (New Zealand)</td></tr>
    <tr><th>Weekly payment schedule</th><td>${esc(money(snapshot.weeklyCents))}/week × ${snapshot.totalWeeks} weeks</td></tr>
    <tr><th>Payment method</th><td>Airwallex card payment. First instalment today, then weekly until paid in full. Goods ship when paid in full.</td></tr>
  </table>

  <h2>Electronic acceptance</h2>
  <p>${esc(snapshot.consentTextSnapshot)}</p>
  <ul>
    <li>The Customer has received a copy of this Agreement and the Notice of Cancellation;</li>
    <li>The Terms and Conditions of Sale (version ${esc(snapshot.termsVersion)}) apply;</li>
    <li>All information in this application is true and correct;</li>
    <li>The Customer consents to receiving notices electronically;</li>
    <li>The Customer is at least 18 years of age.</li>
  </ul>
  <p><strong>Name of Customer:</strong> ${esc(snapshot.customer.fullName)}</p>
  <p><strong>Electronic acceptance:</strong> Yes — Terms accepted at laybuy checkout</p>
  <p><strong>Date:</strong> ${esc(snapshot.agreementDateNz)}</p>

  ${buildTermsHtml()}

  <p class="muted" style="margin-top:28px;">This electronic copy was generated by Smart Laybuy on ${esc(snapshot.agreementDateNz)}. Keep it for your records. Questions: ${esc(supplier.email)} · ${esc(supplier.phone)}</p>
</body>
</html>`;
}

export function renderImmutableApplication(input: BuildApplicationInput) {
  const snapshot = buildApplicationSnapshot(input);
  const htmlWithoutHash = buildLaybuyApplicationHtml(snapshot, "pending");
  const contentHash = hashAgreementContent(snapshot, htmlWithoutHash);
  const agreementHtml = buildLaybuyApplicationHtml(snapshot, contentHash);
  return {
    snapshot,
    snapshotJson: canonicalJson(snapshot),
    agreementHtml,
    contentHash,
  };
}

export function parseApplicationSnapshot(snapshotJson: string): LaybuyApplicationSnapshot {
  return JSON.parse(snapshotJson) as LaybuyApplicationSnapshot;
}
