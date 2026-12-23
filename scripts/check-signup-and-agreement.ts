/**
 * Signup delivery-address validation + agreement HTML/timestamp checks.
 * No production DB, live Airwallex, or live Resend.
 * Run: npx tsx scripts/check-signup-and-agreement.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildContractHtml } from "../src/lib/contract-template";
import {
  isCompleteContractHtml,
  resolveCustomerAgreementHtml,
} from "../src/lib/customer-agreement-html";
import { scopeEmbeddedLegalHtml } from "../src/lib/legal-html";
import { nzSentAt } from "../src/lib/nz-time";
import { resolvedSignupDeliveryAddress, signupSchema } from "../src/lib/signup-schema";

function section(name: string) {
  console.log(`\n== ${name} ==`);
}

const validSignup = {
  email: "jane@example.test",
  password: "password1",
  name: "Jane Smith",
  dateOfBirth: "01/01/1990",
  address: "12 Example Street, Auckland 1010",
  homePhone: "",
  mobilePhone: "0210000000",
  idType: "Passport" as const,
  idNumber: "AB123456",
  acceptTerms: true,
  acceptAge: true,
};

section("sameAsDelivery true accepts empty or omitted deliveryAddress");
{
  const empty = signupSchema.safeParse({
    ...validSignup,
    sameAsDelivery: true,
    deliveryAddress: "",
  });
  assert.equal(empty.success, true, "empty deliveryAddress must pass when sameAsDelivery is true");
  if (empty.success) {
    assert.equal(resolvedSignupDeliveryAddress(empty.data), validSignup.address);
  }

  const omitted = signupSchema.safeParse({
    ...validSignup,
    sameAsDelivery: true,
  });
  assert.equal(omitted.success, true, "omitted deliveryAddress must pass when sameAsDelivery is true");
  if (omitted.success) {
    assert.equal(omitted.data.deliveryAddress, "");
    assert.equal(resolvedSignupDeliveryAddress(omitted.data), validSignup.address);
  }
}

section("sameAsDelivery false rejects missing or short deliveryAddress");
{
  const missing = signupSchema.safeParse({
    ...validSignup,
    sameAsDelivery: false,
  });
  assert.equal(missing.success, false);
  if (!missing.success) {
    assert.equal(missing.error.issues[0]?.message, "Delivery address is required");
  }

  const empty = signupSchema.safeParse({
    ...validSignup,
    sameAsDelivery: false,
    deliveryAddress: "",
  });
  assert.equal(empty.success, false);
  if (!empty.success) {
    assert.equal(empty.error.issues[0]?.message, "Delivery address is required");
  }

  const short = signupSchema.safeParse({
    ...validSignup,
    sameAsDelivery: false,
    deliveryAddress: "12",
  });
  assert.equal(short.success, false);
  if (!short.success) {
    assert.equal(short.error.issues[0]?.message, "Delivery address is required");
  }
}

section("sameAsDelivery false accepts a distinct delivery address");
{
  const distinct = "99 Delivery Road, Wellington 6011";
  const parsed = signupSchema.safeParse({
    ...validSignup,
    sameAsDelivery: false,
    deliveryAddress: distinct,
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(resolvedSignupDeliveryAddress(parsed.data), distinct);
  }
}

section("truncated CustomerAgreement HTML is detected and rebuilt");
{
  const fullHtml = buildContractHtml({
    agreementNumber: "SLB-32712525",
    signedAt: new Date("2026-12-23T01:31:52.000Z"),
    customerName: validSignup.name,
    customerEmail: validSignup.email,
    dateOfBirth: validSignup.dateOfBirth,
    address: validSignup.address,
    deliveryAddress: validSignup.address,
    homePhone: "",
    mobilePhone: validSignup.mobilePhone,
    idType: validSignup.idType,
    idNumber: validSignup.idNumber,
  });
  assert.ok(fullHtml.length > 191);
  assert.equal(fullHtml.slice(0, 191).includes("color: #12151"), true);
  assert.equal(isCompleteContractHtml(fullHtml), true);
  assert.equal(isCompleteContractHtml(fullHtml.slice(0, 191)), false);
  assert.equal(isCompleteContractHtml(""), false);

  const truncated = fullHtml.slice(0, 191);
  const scopedTruncated = scopeEmbeddedLegalHtml(truncated);
  assert.equal(/<style/i.test(scopedTruncated), false, "unclosed style must not blank the page");

  const rebuilt = resolveCustomerAgreementHtml({
    agreementNumber: "SLB-32712525",
    createdAt: new Date("2026-12-23T01:31:52.000Z"),
    customerName: validSignup.name,
    customerEmail: validSignup.email,
    dateOfBirth: validSignup.dateOfBirth,
    address: validSignup.address,
    deliveryAddress: validSignup.address,
    homePhone: "",
    mobilePhone: validSignup.mobilePhone,
    idType: validSignup.idType,
    idNumber: validSignup.idNumber,
    contractHtml: truncated,
  });
  assert.equal(rebuilt.rebuilt, true);
  assert.equal(isCompleteContractHtml(rebuilt.html), true);
  assert.match(rebuilt.html, /Jane Smith/);
  assert.match(scopeEmbeddedLegalHtml(rebuilt.html), /Smart Laybuy Sale Agreement/);

  const kept = resolveCustomerAgreementHtml({
    agreementNumber: "SLB-32712525",
    createdAt: new Date("2026-12-23T01:31:52.000Z"),
    customerName: validSignup.name,
    customerEmail: validSignup.email,
    dateOfBirth: validSignup.dateOfBirth,
    address: validSignup.address,
    deliveryAddress: validSignup.address,
    homePhone: "",
    mobilePhone: validSignup.mobilePhone,
    idType: validSignup.idType,
    idNumber: validSignup.idNumber,
    contractHtml: fullHtml,
  });
  assert.equal(kept.rebuilt, false);
  assert.equal(kept.html, fullHtml);
}

section("agreement sent timestamp uses Pacific/Auckland");
{
  const sent = new Date("2026-12-23T13:31:52.000Z");
  const formatted = nzSentAt(sent);
  assert.match(formatted, /24\/12\/2026/);
  assert.match(formatted, /2:31:52/);
  assert.doesNotMatch(formatted, /23\/12\/2026/);
  const utc = sent.toLocaleString("en-NZ", { timeZone: "UTC" });
  assert.notEqual(formatted, utc);
}

section("schema and migration widen contractHtml");
{
  const schema = readFileSync(join(process.cwd(), "prisma/schema.prisma"), "utf8");
  assert.match(schema, /contractHtml\s+String\s+@db\.LongText/);
  assert.match(schema, /emailError\s+String\?\s+@db\.Text/);
  const migration = readFileSync(
    join(process.cwd(), "prisma/migrations/20261223134500_widen_customer_agreement_text/migration.sql"),
    "utf8",
  );
  assert.match(migration, /MODIFY `contractHtml` LONGTEXT/);
  assert.match(migration, /utf8mb4/);
}

console.log("\nSignup and agreement checks passed.");
