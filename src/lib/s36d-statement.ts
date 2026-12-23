import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { money } from "@/lib/money";
import { nzDate, nzDateTime } from "@/lib/nz-time";
import { getSupplierDetails } from "@/lib/supplier";
import { CANCELLATION_FEE_BASIS } from "@/lib/terms";

export type StatementInput = {
  orderNumber: string;
  applicationNumber?: string | null;
  customerName: string;
  customerEmail: string;
  productName: string;
  totalCents: number;
  paidCents: number;
  weeklyCents: number;
  status: string;
  nextChargeAt?: Date | null;
  generatedAt?: Date;
};

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function outstandingCents(totalCents: number, paidCents: number) {
  return Math.max(0, totalCents - paidCents);
}

export function buildS36dStatementHtml(input: StatementInput) {
  const supplier = getSupplierDetails();
  const generatedAt = input.generatedAt ?? new Date();
  const outstanding = outstandingCents(input.totalCents, input.paidCents);
  const howToPay =
    outstanding <= 0
      ? "This order is paid in full. No further payments are due."
      : input.nextChargeAt
        ? `Weekly payments of ${money(input.weeklyCents)} are charged automatically to the saved card. Next scheduled charge: ${nzDate(input.nextChargeAt)}. You may also contact ${supplier.email} or ${supplier.phone} to arrange payment.`
        : `Pay the outstanding balance by contacting ${supplier.email} or ${supplier.phone}, or by completing payment through your Smart Laybuy account.`;

  return `<!DOCTYPE html>
<html lang="en-NZ">
<head>
<meta charset="utf-8" />
<title>Account statement ${esc(input.orderNumber)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #12151c; font-size: 13px; line-height: 1.45; max-width: 800px; margin: 0 auto; padding: 24px; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #bbb; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #f3efe6; width: 34%; }
  .muted { color: #5c6573; font-size: 12px; }
</style>
</head>
<body>
  <h1>Layby account statement</h1>
  <p class="muted">Fair Trading Act 1986 s 36D — statement of account. Provide within 5 working days of a customer request.</p>
  <table>
    <tr><th>Supplier</th><td>${esc(supplier.legalName)} · ${esc(supplier.streetAddress)} · ${esc(supplier.phone)} · ${esc(supplier.email)}</td></tr>
    <tr><th>Customer</th><td>${esc(input.customerName)} · ${esc(input.customerEmail)}</td></tr>
    <tr><th>Order</th><td>${esc(input.orderNumber)}${input.applicationNumber ? ` · ${esc(input.applicationNumber)}` : ""}</td></tr>
    <tr><th>Goods</th><td>${esc(input.productName)}</td></tr>
    <tr><th>Status</th><td>${esc(input.status.replace(/_/g, " "))}</td></tr>
    <tr><th>Total price</th><td>${esc(money(input.totalCents))}</td></tr>
    <tr><th>Paid to date</th><td>${esc(money(input.paidCents))}</td></tr>
    <tr><th>Outstanding balance</th><td>${esc(money(outstanding))}</td></tr>
    <tr><th>When / how to pay</th><td>${esc(howToPay)}</td></tr>
    <tr><th>Cancellation fee</th><td>${esc(CANCELLATION_FEE_BASIS)}</td></tr>
    <tr><th>Statement date</th><td>${esc(nzDateTime(generatedAt))}</td></tr>
  </table>
  <p>To cancel before taking possession of the goods, give notice to ${esc(supplier.email)} or ${esc(supplier.phone)}.</p>
</body>
</html>`;
}

export async function generateS36dStatementPdf(input: StatementInput) {
  const supplier = getSupplierDetails();
  const generatedAt = input.generatedAt ?? new Date();
  const outstanding = outstandingCents(input.totalCents, input.paidCents);
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595.28, 841.89]);
  let y = 790;
  const draw = (text: string, size: number, useBold = false) => {
    page.drawText(text.slice(0, 110), { x: 48, y, size, font: useBold ? bold : font, color: rgb(0.07, 0.08, 0.11) });
    y -= size + 8;
  };
  draw("Layby account statement (FTA s 36D)", 16, true);
  draw(`Generated ${nzDateTime(generatedAt)}`, 10);
  y -= 8;
  draw(`Supplier: ${supplier.legalName}`, 11);
  draw(`Address: ${supplier.streetAddress}`, 11);
  draw(`Contact: ${supplier.phone} · ${supplier.email}`, 11);
  draw(`Customer: ${input.customerName} · ${input.customerEmail}`, 11);
  draw(`Order: ${input.orderNumber}`, 11);
  draw(`Goods: ${input.productName}`, 11);
  draw(`Total price: ${money(input.totalCents)}`, 11, true);
  draw(`Paid to date: ${money(input.paidCents)}`, 11, true);
  draw(`Outstanding balance: ${money(outstanding)}`, 11, true);
  y -= 6;
  const how =
    outstanding <= 0
      ? "This order is paid in full. No further payments are due."
      : `Outstanding ${money(outstanding)}. Weekly amount ${money(input.weeklyCents)}. Contact ${supplier.email} or ${supplier.phone}.`;
  draw(how, 10);
  y -= 6;
  draw("Cancellation fee basis:", 11, true);
  const fee = CANCELLATION_FEE_BASIS;
  draw(fee.slice(0, 110), 9);
  if (fee.length > 110) draw(fee.slice(110, 220), 9);
  if (fee.length > 220) draw(fee.slice(220, 330), 9);
  const bytes = await doc.save();
  return Buffer.from(bytes);
}
