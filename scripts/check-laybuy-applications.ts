/**
 * Laybuy application / agreement checks.
 * No production DB, live Airwallex, or live Resend.
 * Run: npx tsx scripts/check-laybuy-applications.ts
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isAdminEmail } from "../src/lib/admin-auth";
import { generateAgreementPdf, isPdfBuffer } from "../src/lib/agreement-pdf";
import { signAgreementToken, verifyAgreementToken } from "../src/lib/agreement-token";
import { hashAgreementContent } from "../src/lib/agreement-hash";
import { BuyNowCheckoutBody } from "../src/lib/checkout-buy-now-input";
import {
  RecurringCheckoutBody,
  recurringCheckoutValidationError,
} from "../src/lib/checkout-recurring-input";
import { buildContractHtml, buildTermsHtml } from "../src/lib/contract-template";
import { maskIdNumber } from "../src/lib/id-mask";
import {
  buildApplicationSnapshot,
  renderImmutableApplication,
} from "../src/lib/laybuy-application";
import {
  agreementPdfFilename,
  buildCustomerPaymentEmail,
  buildLaybuyAgreementEmailPayloads,
  buildMerchantPaymentEmail,
} from "../src/lib/order-emails";

process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || "check-script-secret";
process.env.NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://www.smartlaybuy.com";

function section(name: string) {
  console.log(`\n== ${name} ==`);
}

async function main() {

const items = [{ slug: "watch", qty: 1 }];

section("buy now still accepts guest name+email with no session/profile");
assert.equal(
  BuyNowCheckoutBody.safeParse({ name: "Jane Smith", email: "jane@example.com", items }).success,
  true,
);
assert.equal("termsAccepted" in BuyNowCheckoutBody.shape, false);

section("laybuy rejects missing Terms checkbox");
const missingTerms = RecurringCheckoutBody.safeParse({ weeklyCents: 2000, items });
assert.equal(missingTerms.success, false);
if (!missingTerms.success) {
  assert.equal(
    recurringCheckoutValidationError(missingTerms.error),
    "You must accept the Terms and Privacy Policy to start laybuy.",
  );
}
assert.equal(RecurringCheckoutBody.safeParse({ weeklyCents: 2000, items, termsAccepted: false }).success, false);
assert.equal(RecurringCheckoutBody.safeParse({ weeklyCents: 2000, items, termsAccepted: true }).success, true);

section("signup agreement and terms HTML show GST and street address, not NZBN");
const signupHtml = buildContractHtml({
  agreementNumber: "SAMPLE",
  signedAt: new Date("2026-12-24T01:00:00.000Z"),
  customerName: "Jane Smith",
  customerEmail: "jane@example.com",
  dateOfBirth: "01/01/1990",
  address: "1 Queen Street Auckland",
  deliveryAddress: "1 Queen Street Auckland",
  homePhone: "",
  mobilePhone: "0210000000",
  idType: "Passport",
  idNumber: "AB123456",
});
const termsHtml = buildTermsHtml();
assert.match(signupHtml, /110-642-156/);
assert.match(signupHtml, /1 Hobson Street, Auckland CBD, 1010/);
assert.doesNotMatch(signupHtml, /9429042413165/);
assert.match(termsHtml, /110-642-156/);
assert.match(termsHtml, /1 Hobson Street, Auckland CBD, 1010/);
assert.doesNotMatch(termsHtml, /9429042413165/);
const agreementPageSource = readFileSync(
  join(process.cwd(), "src/app/legal/smartlaybuy-agreement/page.tsx"),
  "utf8",
);
assert.doesNotMatch(agreementPageSource, /Have a NZ lawyer review/);

section("immutable snapshot hash determinism");
const acceptedAt = new Date("2026-12-24T01:00:00.000Z");
const input = {
  applicationNumber: "APP-SLB-TEST",
  orderNumber: "SLB-TEST",
  acceptedAt,
  customer: {
    fullName: "Jane Smith",
    email: "jane@example.com",
    dateOfBirth: "01/01/1990",
    address: "1 Queen Street Auckland",
    deliveryAddress: "1 Queen Street Auckland",
    homePhone: "",
    mobilePhone: "0210000000",
    idType: "Passport",
    idNumber: "AB123456",
  },
  items: [{ slug: "watch", name: "Wave Watch", qty: 1, unitPriceCents: 22360, lineCents: 22360 }],
  totalCents: 22360,
  weeklyCents: 2000,
  totalWeeks: 12,
};
const first = renderImmutableApplication(input);
const second = renderImmutableApplication(input);
assert.equal(first.contentHash, second.contentHash);
assert.equal(first.snapshotJson, second.snapshotJson);
assert.match(first.contentHash, /^[a-f0-9]{64}$/);
assert.equal(hashAgreementContent(first.snapshot, first.agreementHtml.replace(first.contentHash, "pending")), first.contentHash);
assert.doesNotMatch(first.agreementHtml, /As selected on Smartlaybuy order/);
assert.match(first.agreementHtml, /Wave Watch/);
assert.match(first.agreementHtml, /\$15 NZ-wide shipping is not included/);
assert.match(first.agreementHtml, /\*\*\*\*3456|ID Number/);
assert.match(first.agreementHtml, /1 Hobson Street, Auckland CBD, 1010/);
assert.match(first.agreementHtml, /GST: 110-642-156/);
assert.doesNotMatch(first.agreementHtml, /NZBN/i);
assert.doesNotMatch(first.agreementHtml, /9429042413165/);
assert.doesNotMatch(first.agreementHtml, /TODO: confirm NZ street address/);
assert.match(first.agreementHtml, /within 7 days \(or 5 working days, whichever is longer\)/);
assert.doesNotMatch(first.agreementHtml, /within 5 working days after/);
assert.doesNotMatch(first.agreementHtml, /WITHIN 5 WORKING DAYS/);

section("PDF generation without Chrome");
const pdf = await generateAgreementPdf(first.snapshot, first.contentHash);
assert.equal(isPdfBuffer(pdf), true);
assert.ok(pdf.length > 500);
assert.equal(pdf.subarray(0, 5).toString("utf8"), "%PDF-");

section("signed printable agreement tokens");
const token = signAgreementToken("SLB-TEST", 60, Date.parse("2026-12-24T00:00:00.000Z"));
assert.equal(verifyAgreementToken(token, "SLB-TEST", Date.parse("2026-12-24T00:00:30.000Z")), true);
assert.equal(verifyAgreementToken(token, "SLB-OTHER", Date.parse("2026-12-24T00:00:30.000Z")), false);
assert.equal(verifyAgreementToken(`${token}x`, "SLB-TEST", Date.parse("2026-12-24T00:00:30.000Z")), false);
assert.equal(verifyAgreementToken(token, "SLB-TEST", Date.parse("2026-12-24T00:02:00.000Z")), false);

section("admin allowlist");
assert.equal(isAdminEmail("contact@newgenweb.tech"), true);
assert.equal(isAdminEmail("Contact@NewGenWeb.tech"), true);
assert.equal(isAdminEmail("jane@example.com"), false);
assert.equal(isAdminEmail(""), false);
assert.equal(isAdminEmail(null), false);

section("laybuy email payload includes PDF + summary + link; buy now omits PDF");
const payloads = await buildLaybuyAgreementEmailPayloads({
  orderNumber: "SLB-TEST",
  customerName: "Jane Smith",
  customerEmail: "jane@example.com",
  productName: "Wave Watch",
  paidAmountCents: 2000,
  totalCents: 22360,
  weeklyCents: 2000,
  totalWeeks: 12,
  paidCents: 2000,
  intentId: "int_test",
  paidAt: acceptedAt,
  snapshotJson: first.snapshotJson,
  contentHash: first.contentHash,
  applicationNumber: "APP-SLB-TEST",
});
assert.equal(payloads.customer.attachments.length, 1);
assert.equal(payloads.customer.attachments[0]?.filename, agreementPdfFilename("SLB-TEST"));
assert.equal(isPdfBuffer(payloads.pdf), true);
assert.match(payloads.customer.html, /Wave Watch/);
assert.match(payloads.customer.html, /Print or save your agreement/);
assert.match(payloads.customer.html, /\/agreement\/order\/SLB-TEST\?token=/);
assert.match(payloads.merchant.html, /APP-SLB-TEST/);
assert.equal(payloads.merchant.attachments.length, 1);

const buyNowCustomer = buildCustomerPaymentEmail({
  kind: "buy_now",
  orderNumber: "SLB-BUY",
  customerName: "Jane Smith",
  productName: "Wave Watch",
  paidAmountCents: 22360,
  totalCents: 22360,
  weeklyCents: 22360,
  totalWeeks: 1,
  paidCents: 22360,
  agreementUrl: "https://www.smartlaybuy.com/account?order=SLB-BUY",
});
assert.doesNotMatch(buyNowCustomer.html, /Print or save your agreement/);
assert.doesNotMatch(buyNowCustomer.html, /attached as a PDF/);
const buyNowMerchant = buildMerchantPaymentEmail({
  kind: "buy_now",
  orderNumber: "SLB-BUY",
  customerEmail: "jane@example.com",
  productName: "Wave Watch",
  paidAmountCents: 22360,
  totalCents: 22360,
  weeklyCents: 22360,
  totalWeeks: 1,
  intentId: "int_buy",
  paidAt: acceptedAt,
});
assert.doesNotMatch(buyNowMerchant.html, /Application:/);

section("customer email/PDF masks ID number");
assert.equal(maskIdNumber("AB123456"), "****3456");
assert.match(payloads.customer.html, /\*\*\*\*3456/);
assert.doesNotMatch(payloads.customer.html, /AB123456/);
assert.doesNotMatch(first.agreementHtml, /AB123456/);
assert.equal(first.snapshot.customer.idNumberMasked, "****3456");
const pdfDir = mkdtempSync(join(tmpdir(), "slb-pdf-"));
const pdfPath = join(pdfDir, "agreement.pdf");
writeFileSync(pdfPath, pdf);
const pdfText = execFileSync("pdftotext", [pdfPath, "-"], { encoding: "utf8" });
assert.doesNotMatch(pdfText, /AB123456/);
assert.match(pdfText, /\*\*\*\*3456/);
assert.match(pdfText, /1 Hobson Street, Auckland CBD, 1010/);
assert.match(pdfText, /GST: 110-642-156/);
assert.match(pdfText, /within 7 days \(or 5 working days, whichever is longer\)/);
assert.doesNotMatch(pdfText, /within 5 working days after/);
assert.doesNotMatch(pdfText, /NZBN/i);
assert.doesNotMatch(pdfText, /9429042413165/);
assert.doesNotMatch(payloads.customer.html, /NZBN/i);
assert.doesNotMatch(payloads.merchant.html, /NZBN/i);
assert.doesNotMatch(payloads.customer.html, /9429042413165/);
assert.doesNotMatch(payloads.merchant.html, /9429042413165/);

section("snapshot builder masks ID");
const snapshot = buildApplicationSnapshot(input);
assert.equal(snapshot.customer.idNumberMasked, "****3456");
assert.equal("idNumber" in snapshot.customer, false);

console.log("\nLaybuy application checks passed.");
}

void main();
