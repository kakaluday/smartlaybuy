/**
 * Signup agreement PDF + short welcome email checks.
 * No production DB, live Airwallex, or live Resend.
 * Run: npx tsx scripts/check-signup-agreement-pdf.ts
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateSignupAgreementPdf, isPdfBuffer } from "../src/lib/agreement-pdf";
import { buildContractHtml } from "../src/lib/contract-template";
import { nzDate } from "../src/lib/nz-time";
import { buildSignupWelcomeEmail, signupAgreementPdfFilename } from "../src/lib/signup-agreement";

process.env.NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://www.smartlaybuy.com";

const party = {
  agreementNumber: "SLB-32712525",
  signedAt: new Date("2026-12-23T13:31:00.000Z"),
  customerName: "SLB Test Dummy",
  customerEmail: "cheapastowing+slbtest20261224@gmail.com",
  dateOfBirth: "01/01/1990",
  address: "1 Hobson Street, Auckland CBD, 1010",
  deliveryAddress: "1 Hobson Street, Auckland CBD, 1010",
  homePhone: "",
  mobilePhone: "0210000001",
  idType: "Drivers Licence",
  idNumber: "TEST-DL-0001",
};

async function main() {
  console.log("\n== NZ signed date ==");
  assert.equal(nzDate(party.signedAt), "24/12/2026");
  const html = buildContractHtml(party);
  assert.match(html, /Signed 24\/12\/2026/);
  assert.doesNotMatch(html, /Signed 23\/12\/2026/);
  assert.match(html, /white-space:\s*nowrap/);
  assert.match(html, /GST: 110-642-156/);
  assert.match(html, /within 7 days \(or 5 working days, whichever is longer\)/);
  assert.doesNotMatch(html, /9429042413165/);
  assert.doesNotMatch(html, /Have a NZ lawyer review/);
  assert.doesNotMatch(html, /10 prompt weekly payments/);
  assert.match(html, /TEST-DL-0001/);

  console.log("\n== short welcome email ==");
  const welcome = buildSignupWelcomeEmail({
    customerName: party.customerName,
    agreementNumber: party.agreementNumber,
  });
  assert.equal(welcome.filename, "Smartlaybuy-Agreement-SLB-32712525.pdf");
  assert.equal(signupAgreementPdfFilename(party.agreementNumber), welcome.filename);
  assert.match(welcome.html, /Kia ora SLB Test Dummy/);
  assert.match(welcome.html, /SLB-32712525/);
  assert.match(welcome.html, /Smartlaybuy-Agreement-SLB-32712525\.pdf/);
  assert.match(welcome.html, /View your agreement online/);
  assert.match(welcome.html, /\/account\/agreement\/SLB-32712525/);
  assert.match(welcome.html, /GST: 110-642-156/);
  assert.match(welcome.html, /1 Hobson Street, Auckland CBD, 1010/);
  assert.doesNotMatch(welcome.html, /Smart Laybuy Sale Agreement/);
  assert.doesNotMatch(welcome.html, /NOTICE TO CUSTOMER/);
  assert.doesNotMatch(welcome.html, /Terms and Conditions of Sale/);
  assert.doesNotMatch(welcome.html, /TEST-DL-0001/);

  const signupSource = readFileSync(join(process.cwd(), "src/app/api/signup/route.ts"), "utf8");
  assert.match(signupSource, /generateSignupAgreementPdf/);
  assert.match(signupSource, /attachments:/);
  assert.doesNotMatch(signupSource, /\$\{contractHtml\}/);

  console.log("\n== signup PDF content ==");
  const pdf = await generateSignupAgreementPdf(party);
  assert.equal(isPdfBuffer(pdf), true);
  assert.ok(pdf.length > 2000);
  const dir = mkdtempSync(join(tmpdir(), "slb-signup-pdf-"));
  const pdfPath = join(dir, welcome.filename);
  writeFileSync(pdfPath, pdf);
  const pdfText = execFileSync("pdftotext", [pdfPath, "-"], { encoding: "utf8" });
  const pdfLayout = execFileSync("pdftotext", ["-layout", pdfPath, "-"], { encoding: "utf8" });
  assert.match(pdfText, /Smart Laybuy Sale Agreement/);
  assert.match(pdfText, /SLB-32712525/);
  assert.match(pdfText, /24\/12\/2026/);
  assert.doesNotMatch(pdfText, /Signed 23\/12\/2026/);
  assert.match(pdfText, /1 Hobson Street, Auckland CBD, 1010/);
  assert.match(pdfText, /GST: 110-642-156/);
  assert.doesNotMatch(pdfText, /110-\n/);
  assert.match(pdfText, /within 7 days \(or 5 working days, whichever is longer\)/);
  assert.match(pdfText, /SLB Test Dummy/);
  assert.match(pdfText, /cheapastowing\+slbtest20261224@gmail.com/);
  assert.match(pdfLayout, /GST: 110-642-156/);
  assert.doesNotMatch(pdfLayout, /110-\s*\n\s*642-156/);
  assert.match(pdfText, /TEST-DL-0001/);
  assert.match(pdfText, /Terms and Conditions of Sale/);
  assert.match(pdfText, /16\. GENERAL/);
  assert.match(pdfText, /Page 1 of/);
  assert.doesNotMatch(pdfText, /9429042413165/);
  assert.doesNotMatch(pdfText, /Have a NZ lawyer review/);
  assert.doesNotMatch(pdfText, /10 prompt weekly payments/);
  assert.doesNotMatch(pdfText, /NZBN/i);

  console.log("\nSignup agreement PDF checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
