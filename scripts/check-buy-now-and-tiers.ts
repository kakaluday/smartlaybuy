/**
 * Buy Now + weekly tier checks. No database, Airwallex, or live email.
 * Run: npx tsx scripts/check-buy-now-and-tiers.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isBuyNowContract } from "../src/lib/buy-now";
import { buyNowFigures } from "../src/lib/cart-pricing";
import { BuyNowCheckoutBody } from "../src/lib/checkout-buy-now-input";
import {
  RecurringCheckoutBody,
  recurringCheckoutValidationError,
} from "../src/lib/checkout-recurring-input";
import { WEEKLY_AMOUNT_CENTS, WEEKLY_AMOUNT_COPY } from "../src/lib/money";
import {
  buildCustomerPaymentEmail,
  buildMerchantPaymentEmail,
  paymentEmailKind,
} from "../src/lib/order-emails";

function section(name: string) {
  console.log(`\n== ${name} ==`);
}

section("weekly tiers");
assert.deepEqual([...WEEKLY_AMOUNT_CENTS], [2000, 4000, 5000, 6000, 8000, 10000]);
assert.equal(WEEKLY_AMOUNT_COPY, "$20, $40, $50, $60, $80, or $100");

const baseItems = [{ slug: "watch", qty: 1 }];
const checkoutBase = { name: "Jane Smith", email: "jane@example.com", items: baseItems, termsAccepted: true as const };

for (const weeklyCents of WEEKLY_AMOUNT_CENTS) {
  const parsed = RecurringCheckoutBody.safeParse({ ...checkoutBase, weeklyCents });
  assert.equal(parsed.success, true, `expected ${weeklyCents} to be accepted`);
}

for (const weeklyCents of [1500, 3000, 7000, 9000]) {
  const parsed = RecurringCheckoutBody.safeParse({ ...checkoutBase, weeklyCents });
  assert.equal(parsed.success, false, `expected ${weeklyCents} to be rejected`);
  if (!parsed.success) {
    assert.equal(
      recurringCheckoutValidationError(parsed.error),
      "Choose a weekly amount of $20, $40, $50, $60, $80, or $100.",
    );
  }
}

const fifty = RecurringCheckoutBody.safeParse({ ...checkoutBase, weeklyCents: 5000 });
assert.equal(fifty.success, true, "$50 must stay available");

const missingTerms = RecurringCheckoutBody.safeParse({
  name: "Jane Smith",
  email: "jane@example.com",
  items: baseItems,
  weeklyCents: 2000,
});
assert.equal(missingTerms.success, false, "laybuy must reject a missing Terms checkbox");

section("buy now input + figures");
assert.equal(BuyNowCheckoutBody.safeParse(checkoutBase).success, true);
assert.equal(BuyNowCheckoutBody.safeParse({ ...checkoutBase, items: [] }).success, false);
const figures = buyNowFigures(22360);
assert.equal(figures.weeklyCents, 22360);
assert.equal(figures.totalCents, 22360);
assert.equal(figures.weeks, 1);
assert.equal(figures.intentAmountDollars, 223.6);

section("isBuyNowContract + weekly skip guard");
assert.equal(isBuyNowContract({ weeklyCents: 22360, totalCents: 22360 }), true);
assert.equal(isBuyNowContract({ weeklyCents: 2000, totalCents: 22360 }), false);
assert.equal(isBuyNowContract({ weeklyCents: 5000, totalCents: 22360 }), false);
assert.equal(isBuyNowContract({ weeklyCents: 0, totalCents: 0 }), false);

const billing = readFileSync(join(process.cwd(), "src/lib/billing.ts"), "utf8");
assert.match(billing, /isBuyNowContract\(contract\)/);
assert.match(billing, /reason: "buy_now"/);
assert.match(billing, /!isBuyNowContract\(c\)/);
const cron = readFileSync(join(process.cwd(), "src/app/api/cron/weekly-charges/route.ts"), "utf8");
assert.match(cron, /chargeDueContracts/);

section("buy now emails");
assert.equal(paymentEmailKind(0, true), "buy_now");
assert.equal(paymentEmailKind(0, false), "initial");

const customer = buildCustomerPaymentEmail({
  kind: "buy_now",
  orderNumber: "SLB-TEST",
  customerName: "Jane Smith",
  productName: "Wave Watch",
  paidAmountCents: 22360,
  totalCents: 22360,
  weeklyCents: 22360,
  totalWeeks: 1,
  paidCents: 22360,
  agreementUrl: "https://www.smartlaybuy.com/account?order=SLB-TEST",
});
assert.match(customer.html, /full one-time payment/i);
assert.match(customer.html, /paid in full/i);
assert.doesNotMatch(customer.html, /first weekly payment/i);
assert.doesNotMatch(customer.html, /Weekly schedule/i);
assert.doesNotMatch(customer.subject, /weekly/i);

const merchant = buildMerchantPaymentEmail({
  kind: "buy_now",
  orderNumber: "SLB-TEST",
  customerEmail: "jane@example.com",
  productName: "Wave Watch",
  paidAmountCents: 22360,
  totalCents: 22360,
  weeklyCents: 22360,
  totalWeeks: 1,
  intentId: "int_test",
  paidAt: new Date("2026-12-23T00:00:00.000Z"),
});
assert.match(merchant.subject, /Buy Now/);
assert.match(merchant.html, /Full one-time payment/);
assert.doesNotMatch(merchant.html, /Weekly amount/);
assert.doesNotMatch(merchant.html, /Weekly schedule/);

const laybuyCustomer = buildCustomerPaymentEmail({
  kind: "initial",
  orderNumber: "SLB-LAYBUY",
  customerName: "Jane Smith",
  productName: "Wave Watch",
  paidAmountCents: 2000,
  totalCents: 22360,
  weeklyCents: 2000,
  totalWeeks: 12,
  paidCents: 2000,
  agreementUrl: "https://www.smartlaybuy.com/account?order=SLB-LAYBUY",
});
assert.match(laybuyCustomer.html, /first weekly payment/);
assert.match(laybuyCustomer.html, /Weekly schedule/);

console.log("\nBuy Now and weekly tier checks passed.");
