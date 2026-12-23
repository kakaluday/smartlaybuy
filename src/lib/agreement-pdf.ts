import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { money } from "@/lib/money";
import type { LaybuyApplicationSnapshot } from "@/lib/laybuy-application";

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 48;
const PAGE_WIDTH = A4[0];
const PAGE_HEIGHT = A4[1];
const MAX_WIDTH = PAGE_WIDTH - MARGIN * 2;

type DrawCtx = {
  doc: PDFDocument;
  page: PDFPage;
  font: PDFFont;
  bold: PDFFont;
  y: number;
};

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function ensureSpace(ctx: DrawCtx, needed: number) {
  if (ctx.y - needed >= MARGIN) return;
  ctx.page = ctx.doc.addPage(A4);
  ctx.y = PAGE_HEIGHT - MARGIN;
}

function drawLines(ctx: DrawCtx, lines: string[], size: number, font: PDFFont, color = rgb(0.07, 0.08, 0.11), gap = 3) {
  for (const line of lines) {
    ensureSpace(ctx, size + gap);
    ctx.page.drawText(line, { x: MARGIN, y: ctx.y - size, size, font, color });
    ctx.y -= size + gap;
  }
}

function heading(ctx: DrawCtx, text: string) {
  ctx.y -= 10;
  drawLines(ctx, [text], 13, ctx.bold);
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y + 2 },
    end: { x: PAGE_WIDTH - MARGIN, y: ctx.y + 2 },
    thickness: 0.6,
    color: rgb(0.7, 0.72, 0.76),
  });
  ctx.y -= 8;
}

function paragraph(ctx: DrawCtx, text: string, size = 10) {
  drawLines(ctx, wrapText(text, ctx.font, size, MAX_WIDTH), size, ctx.font);
  ctx.y -= 4;
}

function kv(ctx: DrawCtx, label: string, value: string) {
  const labelWidth = 150;
  const valueLines = wrapText(value, ctx.font, 10, MAX_WIDTH - labelWidth);
  ensureSpace(ctx, 14 * valueLines.length);
  ctx.page.drawText(label, { x: MARGIN, y: ctx.y - 10, size: 10, font: ctx.bold, color: rgb(0.2, 0.22, 0.28) });
  valueLines.forEach((line, i) => {
    ctx.page.drawText(line, {
      x: MARGIN + labelWidth,
      y: ctx.y - 10 - i * 13,
      size: 10,
      font: ctx.font,
      color: rgb(0.07, 0.08, 0.11),
    });
  });
  ctx.y -= Math.max(14, valueLines.length * 13);
}

/**
 * Pure-JS A4 PDF of the immutable laybuy application.
 * Uses pdf-lib standard Helvetica fonts only — no filesystem fonts, no Chrome.
 */
export async function generateAgreementPdf(snapshot: LaybuyApplicationSnapshot, contentHash: string) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage(A4);
  const ctx: DrawCtx = { doc, page, font, bold, y: PAGE_HEIGHT - MARGIN };

  drawLines(ctx, ["Smart Laybuy Application & Sale Agreement"], 16, bold);
  paragraph(ctx, "Layby sale agreement under the Fair Trading Act 1986. This PDF is generated from the immutable checkout snapshot.");

  heading(ctx, "Record metadata");
  kv(ctx, "Application", snapshot.applicationNumber);
  kv(ctx, "Order", snapshot.orderNumber);
  kv(ctx, "Terms version", snapshot.termsVersion);
  kv(ctx, "Accepted", snapshot.termsAcceptedAtNz);
  kv(ctx, "SHA-256", contentHash);

  heading(ctx, "Supplier");
  kv(ctx, "Name", `${snapshot.supplier.tradingAs} (${snapshot.supplier.legalName})`);
  kv(ctx, "Street address", snapshot.supplier.streetAddress);
  kv(ctx, "Phone", snapshot.supplier.phone);
  kv(ctx, "Email", snapshot.supplier.email);
  if (snapshot.supplier.gst) paragraph(ctx, `GST: ${snapshot.supplier.gst}`);

  heading(ctx, "Customer");
  kv(ctx, "Name", snapshot.customer.fullName);
  kv(ctx, "Email", snapshot.customer.email);
  kv(ctx, "Date of birth", snapshot.customer.dateOfBirth);
  kv(ctx, "Address", snapshot.customer.address);
  kv(ctx, "Delivery address", snapshot.customer.deliveryAddress);
  kv(ctx, "Home phone", snapshot.customer.homePhone || "—");
  kv(ctx, "Mobile", snapshot.customer.mobilePhone || "—");
  kv(ctx, "ID type", snapshot.customer.idType || "—");
  kv(ctx, "ID number", snapshot.customer.idNumberMasked);

  heading(ctx, "Description of goods");
  for (const item of snapshot.items) {
    paragraph(
      ctx,
      `${item.name} (${item.slug}) · qty ${item.qty} · ${money(item.unitPriceCents)} each · line ${money(item.lineCents)}`,
    );
  }

  heading(ctx, "Price and weekly schedule");
  kv(ctx, "Total payable", `${money(snapshot.totalCents)} merchandise, incl. GST`);
  paragraph(ctx, snapshot.shippingNote);
  kv(ctx, "Agreement date", `${snapshot.agreementDateNz} (New Zealand)`);
  kv(ctx, "Schedule", `${money(snapshot.weeklyCents)}/week × ${snapshot.totalWeeks} weeks`);
  paragraph(ctx, "Goods ship when paid in full. Payments are processed by Airwallex.");

  heading(ctx, "Cancellation rights");
  paragraph(ctx, snapshot.cancellationSummary);
  paragraph(ctx, snapshot.cancellationFeeBasis);

  heading(ctx, "Electronic acceptance");
  paragraph(ctx, snapshot.consentTextSnapshot);
  kv(ctx, "Customer", snapshot.customer.fullName);
  kv(ctx, "Accepted", snapshot.termsAcceptedAtNz);

  heading(ctx, "Terms summary");
  paragraph(
    ctx,
    `The full Terms and Conditions of Sale (version ${snapshot.termsVersion}) are stored with this agreement HTML record and published at /legal/terms. Title remains with the Supplier until the goods are paid in full. Nothing in the Terms excludes rights under the Consumer Guarantees Act 1993 or Fair Trading Act 1986 that cannot be excluded.`,
  );

  const bytes = await doc.save();
  return Buffer.from(bytes);
}

export function isPdfBuffer(buffer: Buffer) {
  return buffer.subarray(0, 5).toString("utf8") === "%PDF-";
}

export { generateSignupAgreementPdf } from "@/lib/signup-agreement-pdf";
