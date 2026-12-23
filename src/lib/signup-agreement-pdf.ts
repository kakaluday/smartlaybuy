import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { buildTermsHtml, type ContractParty } from "@/lib/contract-template";
import { nzDate } from "@/lib/nz-time";
import { getSupplierDetails } from "@/lib/supplier";

const A4: [number, number] = [595.28, 841.89];
const PAGE_WIDTH = A4[0];
const PAGE_HEIGHT = A4[1];
const MARGIN_X = 42;
const MARGIN_TOP = 44;
const MARGIN_BOTTOM = 54;
const MAX_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const FOOTER_Y = 28;

const INK = rgb(0.07, 0.08, 0.11);
const MUTED = rgb(0.36, 0.4, 0.45);
const LINE = rgb(0.73, 0.73, 0.73);
const HEADER_BG = rgb(0.953, 0.937, 0.902);
const NOTICE_BG = rgb(1, 0.973, 0.902);
const NOTICE_BORDER = rgb(0.902, 0.827, 0.6);

type DrawCtx = {
  doc: PDFDocument;
  page: PDFPage;
  font: PDFFont;
  bold: PDFFont;
  y: number;
};

type Cell = {
  text: string;
  header?: boolean;
  colspan?: number;
};

function pdfSafe(value: string) {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u00B7/g, "|")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\t\n\r\x20-\x7E\xA0-\xFF]/g, "");
}

function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function htmlToPlain(html: string) {
  return pdfSafe(
    decodeEntities(
      html
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
    ),
  );
}

function breakLongToken(word: string, font: PDFFont, size: number, maxWidth: number) {
  if (font.widthOfTextAtSize(word, size) <= maxWidth) return [word];
  const pieces = word.split(/(?<=[@._+-])/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  const flushChunk = (token: string) => {
    let chunk = "";
    for (const char of token) {
      const trial = chunk + char;
      if (font.widthOfTextAtSize(trial, size) <= maxWidth) {
        chunk = trial;
      } else {
        if (chunk) lines.push(chunk);
        chunk = char;
      }
    }
    current = chunk;
  };
  for (const piece of pieces) {
    const next = current + piece;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    if (font.widthOfTextAtSize(piece, size) <= maxWidth) {
      current = piece;
    } else {
      flushChunk(piece);
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [word];
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const paragraphs = pdfSafe(text).split("\n");
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) lines.push(current);
      const broken = breakLongToken(word, font, size, maxWidth);
      for (let i = 0; i < broken.length - 1; i += 1) lines.push(broken[i] ?? "");
      current = broken[broken.length - 1] ?? "";
    }
    if (current) lines.push(current);
  }
  return lines.length ? lines : [""];
}

function contentBottom() {
  return MARGIN_BOTTOM;
}

function ensureSpace(ctx: DrawCtx, needed: number) {
  if (ctx.y - needed >= contentBottom()) return;
  ctx.page = ctx.doc.addPage(A4);
  ctx.y = PAGE_HEIGHT - MARGIN_TOP;
}

function drawLines(
  ctx: DrawCtx,
  lines: string[],
  size: number,
  font: PDFFont,
  color = INK,
  gap = 3,
  x = MARGIN_X,
) {
  for (const line of lines) {
    ensureSpace(ctx, size + gap);
    if (line) {
      ctx.page.drawText(line, { x, y: ctx.y - size, size, font, color });
    }
    ctx.y -= size + gap;
  }
}

function heading(ctx: DrawCtx, text: string) {
  ctx.y -= 8;
  ensureSpace(ctx, 64);
  drawLines(ctx, [pdfSafe(text)], 12, ctx.bold, INK, 4);
  ctx.page.drawLine({
    start: { x: MARGIN_X, y: ctx.y + 2 },
    end: { x: PAGE_WIDTH - MARGIN_X, y: ctx.y + 2 },
    thickness: 0.7,
    color: LINE,
  });
  ctx.y -= 8;
}

function paragraph(ctx: DrawCtx, text: string, size = 9.5, color = INK, gapAfter = 6) {
  const lines = wrapText(text, ctx.font, size, MAX_WIDTH);
  drawLines(ctx, lines, size, ctx.font, color, 2.5);
  ctx.y -= gapAfter;
}

function cellLines(cell: Cell, font: PDFFont, bold: PDFFont, width: number) {
  const size = 8.5;
  const padX = 5;
  return wrapText(cell.text || " ", cell.header ? bold : font, size, Math.max(12, width - padX * 2));
}

function drawTable(ctx: DrawCtx, rows: Cell[][]) {
  const colCount = Math.max(...rows.map((row) => row.reduce((sum, cell) => sum + (cell.colspan || 1), 0)));
  const colWidth = MAX_WIDTH / colCount;
  const size = 8.5;
  const lineH = 11;
  const padY = 4;

  ctx.y -= 4;
  for (const row of rows) {
    const widths: number[] = [];
    const wrapped: string[][] = [];
    for (const cell of row) {
      const span = cell.colspan || 1;
      const width = colWidth * span;
      widths.push(width);
      wrapped.push(cellLines(cell, ctx.font, ctx.bold, width));
    }
    const rowHeight = Math.max(...wrapped.map((lines) => lines.length)) * lineH + padY * 2;
    ensureSpace(ctx, rowHeight + 1);

    let x = MARGIN_X;
    const top = ctx.y;
    const bottom = ctx.y - rowHeight;
    row.forEach((cell, i) => {
      const width = widths[i] ?? colWidth;
      if (cell.header) {
        ctx.page.drawRectangle({
          x,
          y: bottom,
          width,
          height: rowHeight,
          color: HEADER_BG,
        });
      }
      ctx.page.drawRectangle({
        x,
        y: bottom,
        width,
        height: rowHeight,
        borderColor: LINE,
        borderWidth: 0.7,
      });
      wrapped[i]?.forEach((line, lineIndex) => {
        ctx.page.drawText(line, {
          x: x + 5,
          y: top - padY - size - lineIndex * lineH,
          size,
          font: cell.header ? ctx.bold : ctx.font,
          color: INK,
        });
      });
      x += width;
    });
    ctx.y = bottom;
  }
  ctx.y -= 8;
}

function drawNotice(ctx: DrawCtx, title: string, paragraphs: string[]) {
  const pad = 8;
  const titleSize = 9.5;
  const bodySize = 8.5;
  const innerWidth = MAX_WIDTH - pad * 2;
  const titleLines = wrapText(title, ctx.bold, titleSize, innerWidth);
  const bodyLines = paragraphs.flatMap((text, index) => {
    const lines = wrapText(text, ctx.font, bodySize, innerWidth);
    return index === 0 ? lines : ["", ...lines];
  });
  const height =
    pad * 2 + titleLines.length * 12 + 6 + bodyLines.length * 11;
  if (ctx.y - height < contentBottom()) {
    ctx.page = ctx.doc.addPage(A4);
    ctx.y = PAGE_HEIGHT - MARGIN_TOP;
  }
  const top = ctx.y;
  const bottom = ctx.y - height;
  ctx.page.drawRectangle({
    x: MARGIN_X,
    y: bottom,
    width: MAX_WIDTH,
    height,
    color: NOTICE_BG,
    borderColor: NOTICE_BORDER,
    borderWidth: 0.9,
  });
  let y = top - pad - titleSize;
  for (const line of titleLines) {
    ctx.page.drawText(line, { x: MARGIN_X + pad, y, size: titleSize, font: ctx.bold, color: INK });
    y -= 12;
  }
  y -= 4;
  for (const line of bodyLines) {
    if (line) {
      ctx.page.drawText(line, { x: MARGIN_X + pad, y, size: bodySize, font: ctx.font, color: INK });
    }
    y -= 11;
  }
  ctx.y = bottom - 10;
}

function drawBullets(ctx: DrawCtx, items: string[]) {
  for (const item of items) {
    const lines = wrapText(item, ctx.font, 9.5, MAX_WIDTH - 14);
    ensureSpace(ctx, lines.length * 12 + 2);
    ctx.page.drawText("-", { x: MARGIN_X, y: ctx.y - 9.5, size: 9.5, font: ctx.font, color: INK });
    lines.forEach((line, i) => {
      ctx.page.drawText(line, {
        x: MARGIN_X + 12,
        y: ctx.y - 9.5 - i * 12,
        size: 9.5,
        font: ctx.font,
        color: INK,
      });
    });
    ctx.y -= lines.length * 12 + 2;
  }
  ctx.y -= 4;
}

function termsParagraphs() {
  const html = buildTermsHtml();
  const blocks: { kind: "h2" | "section" | "p" | "muted"; text: string }[] = [];
  const re = /<(h2|p)([^>]*)>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const tag = match[1]?.toLowerCase();
    const attrs = match[2] || "";
    const inner = match[3] || "";
    const text = htmlToPlain(inner);
    if (!text) continue;
    if (tag === "h2") {
      blocks.push({ kind: "h2", text });
      continue;
    }
    if (/\bmuted\b/.test(attrs)) {
      blocks.push({ kind: "muted", text });
      continue;
    }
    const section = inner.match(/^\s*<strong>([\s\S]*?)<\/strong>\s*(?:<br\s*\/?>)?([\s\S]*)$/i);
    if (section) {
      const title = htmlToPlain(section[1] || "");
      const body = htmlToPlain(section[2] || "");
      if (title) blocks.push({ kind: "section", text: title });
      if (body) blocks.push({ kind: "p", text: body });
      continue;
    }
    blocks.push({ kind: "p", text });
  }
  return blocks;
}

function stampFooters(doc: PDFDocument, font: PDFFont, agreementNumber: string) {
  const pages = doc.getPages();
  const total = pages.length;
  pages.forEach((page, index) => {
    const label = pdfSafe(
      `Smart Laybuy Sale Agreement  ${agreementNumber}  |  Page ${index + 1} of ${total}`,
    );
    page.drawLine({
      start: { x: MARGIN_X, y: FOOTER_Y + 12 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: FOOTER_Y + 12 },
      thickness: 0.5,
      color: LINE,
    });
    page.drawText(label, {
      x: MARGIN_X,
      y: FOOTER_Y,
      size: 8,
      font,
      color: MUTED,
    });
  });
}

/**
 * Full A4 signup sale agreement PDF, including FTA notices and Terms 1-16.
 * Uses pdf-lib Helvetica only, matching the existing laybuy PDF helper.
 */
export async function generateSignupAgreementPdf(party: ContractParty) {
  const supplier = getSupplierDetails();
  const signed = nzDate(party.signedAt);
  const productName = party.productName ?? "As selected on Smartlaybuy order";
  const productDescription = party.productDescription ?? "As per www.smartlaybuy.com";
  const colour = party.colour ?? "As ordered";
  const size = party.size ?? "As ordered";
  const price = party.priceInclGst ?? "As per selected product";
  const promotion = party.promotion ?? "-";
  const instalment = party.instalmentStart ?? "As agreed at checkout";
  const minPay = party.minAmountPerPayment ?? "From $20.00";
  const numPay = party.numPayments ?? "Until paid in full";
  const freq = party.paymentFrequency ?? "Weekly";
  const planId = party.planId ?? "Smartlaybuy weekly";
  const delivery = party.deliveryNote ?? "Ships when paid in full";
  const consultant = party.consultantName ?? "Online";

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage(A4);
  const ctx: DrawCtx = { doc, page, font, bold, y: PAGE_HEIGHT - MARGIN_TOP };

  drawLines(ctx, ["Smart Laybuy Sale Agreement"], 16, bold, INK, 4);
  paragraph(
    ctx,
    `Agreement No. ${party.agreementNumber}  |  Signed ${signed} (New Zealand)`,
    9,
    MUTED,
    8,
  );

  drawTable(ctx, [
    [
      { text: "Sales Consultant", header: true },
      { text: consultant },
      { text: "Customer Number", header: true },
      { text: party.agreementNumber },
    ],
    [
      { text: "Supplier", header: true },
      {
        text: [
          `${supplier.tradingAs} (${supplier.legalName})`,
          supplier.streetAddress,
          `Phone: ${supplier.phone}`,
          `Email: ${supplier.email}`,
          `Web: ${supplier.web}`,
          `GST: ${supplier.gst}`,
        ].join("\n"),
        colspan: 3,
      },
    ],
  ]);

  drawNotice(ctx, "NOTICE TO CUSTOMER: STATEMENT OF RIGHT TO CANCEL", [
    "FAIR TRADING ACT 1986 AND UNINVITED DIRECT SALES - Cooling Off Period: If the price payable under this agreement is more than $100 and relates to a sale made as a result of uninvited negotiations in the customer's home or workplace or by telephone, it is an uninvited direct sale and the Fair Trading Act gives you a right to cancel this Agreement, without providing any reason, by giving notice of cancellation to the Supplier within 7 days (or 5 working days, whichever is longer) after receiving a copy of this Agreement. If you cancel this agreement within that time, the Supplier will repay all the money paid by you to the Supplier under this Agreement.",
    `FAIR TRADING ACT 1986 AND LAYBY SALES: This Agreement is a layby sale agreement. The Customer may cancel this Agreement at any time before the Customer takes possession of the goods, by giving notice of cancellation to the Supplier. However, a cancellation charge may be imposed if the Customer cancels this Agreement, of an amount equal to the Supplier's reasonable costs arising directly from the Agreement. Reasonable costs may include, for example, loss in value of the goods, costs incurred in storing and insuring goods, and administration costs. Contact details for ${supplier.tradingAs} are at the top of this Agreement.`,
  ]);

  heading(ctx, "Customer details");
  drawTable(ctx, [
    [
      { text: "Name", header: true },
      { text: party.customerName, colspan: 3 },
    ],
    [
      { text: "Email", header: true },
      { text: party.customerEmail, colspan: 3 },
    ],
    [
      { text: "Date of Birth", header: true },
      { text: party.dateOfBirth, colspan: 3 },
    ],
    [
      { text: "Address", header: true },
      { text: party.address, colspan: 3 },
    ],
    [
      { text: "Delivery Address", header: true },
      { text: party.deliveryAddress, colspan: 3 },
    ],
    [
      { text: "Home Phone", header: true },
      { text: party.homePhone || "-" },
      { text: "Mobile", header: true },
      { text: party.mobilePhone || "-" },
    ],
    [
      { text: "Identification", header: true },
      { text: party.idType || "-" },
      { text: "ID Number", header: true },
      { text: party.idNumber || "-" },
    ],
  ]);

  heading(ctx, "Product and pricing details");
  paragraph(
    ctx,
    "At account signup, product lines may show placeholders. Final product, price and instalment schedule are confirmed when you start a Smartlaybuy order (and a replacement agreement page will be issued for that order).",
    8.5,
    MUTED,
  );
  drawTable(ctx, [
    [
      { text: "Product Name", header: true },
      { text: productName },
      { text: "Price (incl. GST)", header: true },
      { text: price },
    ],
    [
      { text: "Product Description", header: true },
      { text: productDescription },
      { text: "Promotion", header: true },
      { text: promotion },
    ],
    [
      { text: "Colour (indicative)", header: true },
      { text: colour },
      { text: "Total Price", header: true },
      { text: price },
    ],
    [
      { text: "Size / Specs", header: true },
      { text: size },
      { text: "Instalment details", header: true },
      { text: instalment },
    ],
    [
      { text: "Account Number", header: true },
      { text: party.agreementNumber },
      { text: "Min amount per payment", header: true },
      { text: minPay },
    ],
    [
      { text: "Plan ID", header: true },
      { text: planId },
      { text: "Number of payments", header: true },
      { text: numPay },
    ],
    [
      { text: "Delivery", header: true },
      { text: delivery },
      { text: "Payment frequency", header: true },
      { text: freq },
    ],
  ]);

  heading(ctx, "Execution by customer");
  paragraph(
    ctx,
    "By signing (electronically accepting) this Agreement, the Customer acknowledges and agrees that:",
  );
  drawBullets(ctx, [
    "The Customer has received a copy of this Agreement and the Notice of Cancellation;",
    "The Terms and Conditions of Sale (Terms) attached apply to the supply of goods to the Customer by the Supplier. The Customer has been provided with the Terms, has read and understood the Terms, and agrees to be bound by the Terms;",
    "All information in this application is true and correct, and that if there are any changes, the Customer will immediately notify the Supplier;",
    "The Customer consents to receiving notices, communications and information from the Supplier in electronic form;",
    "The Customer is at least 18 years of age.",
  ]);
  paragraph(ctx, `Name of Customer: ${party.customerName}`, 9.5, INK, 3);
  paragraph(ctx, `Date of Birth: ${party.dateOfBirth}`, 9.5, INK, 3);
  paragraph(ctx, "Electronic acceptance: Yes - via Smart Laybuy signup", 9.5, INK, 3);
  paragraph(ctx, `Date: ${signed}`, 9.5, INK, 8);

  for (const block of termsParagraphs()) {
    if (block.kind === "h2") heading(ctx, block.text);
    else if (block.kind === "section") {
      ctx.y -= 4;
      ensureSpace(ctx, 28);
      drawLines(ctx, wrapText(block.text, ctx.bold, 10, MAX_WIDTH), 10, ctx.bold, INK, 3);
      ctx.y -= 2;
    } else if (block.kind === "muted") paragraph(ctx, block.text, 8.5, MUTED, 6);
    else paragraph(ctx, block.text, 9, INK, 6);
  }

  paragraph(
    ctx,
    `This electronic copy was generated by Smart Laybuy on ${signed}. Keep it for your records. Questions: ${supplier.email} | ${supplier.phone}`,
    8.5,
    MUTED,
    4,
  );

  stampFooters(doc, font, party.agreementNumber);
  const bytes = await doc.save();
  return Buffer.from(bytes);
}
