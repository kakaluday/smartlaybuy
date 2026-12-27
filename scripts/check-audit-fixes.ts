/**
 * Lightweight checks for the Dec 23 audit follow-up.
 * Does not send live emails, talk to Airwallex, or touch the database.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_APP_URL, appUrl } from "../src/lib/app-url";
import {
  MAX_CHARGE_ATTEMPTS,
  formatChargeError,
  isPausedChargeError,
  merchantOrderIdForWeek,
  nextCronRetryAt,
  parseChargeAttempt,
  usableSavedMethod,
  weeklyChargeRequestId,
  weekIndexFor,
} from "../src/lib/billing-schedule";
import { CheckoutSyncBody, publicCheckoutSyncResult } from "../src/lib/checkout-sync-input";
import { authorizeCronRequest } from "../src/lib/cron-auth";
import { resolveEmailFrom, sendEmail } from "../src/lib/email";
import { paymentEmailKind } from "../src/lib/order-emails";
import {
  AUTH_EMAIL_LIMIT,
  AUTH_WINDOW_MS,
  resetRateLimitStore,
  takeRateLimit,
} from "../src/lib/rate-limit";

function section(name: string) {
  console.log(`\n== ${name} ==`);
}

async function testEmailLoggingAndSkip() {
  section("email missing-key warning + from fallback");
  const warnings: string[] = [];
  const errors: string[] = [];
  const origWarn = console.warn;
  const origError = console.error;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map(String).join(" "));
  };
  console.error = (...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  };

  const prev = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    RESEND_FROM: process.env.RESEND_FROM,
  };

  try {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.RESEND_FROM;

    const fallback = resolveEmailFrom();
    assert.equal(fallback.fallback, true);
    assert.match(fallback.from, /onboarding@resend\.dev/);

    const skipped = await sendEmail({
      to: "nobody@example.test",
      subject: "skip-test",
      html: "<p>skip</p>",
    });
    assert.equal(skipped.ok, true);
    assert.equal(skipped.skipped, true);
    assert.ok(warnings.some((line) => line.includes("RESEND_API_KEY not set")));
    assert.ok(warnings.some((line) => line.includes("onboarding@resend.dev")));
    assert.ok(!warnings.join("\n").includes("re_"));

    process.env.EMAIL_FROM = "Smart Laybuy <noreply@example.test>";
    process.env.RESEND_API_KEY = "test_resend_key_not_real";
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: "invalid from" }), { status: 422 })) as typeof fetch;
    try {
      const failed = await sendEmail({
        to: "nobody@example.test",
        subject: "fail-test",
        html: "<p>fail</p>",
      });
      assert.equal(failed.ok, false);
      assert.ok(errors.some((line) => line.includes("422") || line.includes("Resend rejected")));
      assert.ok(!errors.join("\n").includes("test_resend_key_not_real"));
    } finally {
      globalThis.fetch = origFetch;
    }
  } finally {
    console.warn = origWarn;
    console.error = origError;
    if (prev.RESEND_API_KEY === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prev.RESEND_API_KEY;
    if (prev.EMAIL_FROM === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = prev.EMAIL_FROM;
    if (prev.RESEND_FROM === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = prev.RESEND_FROM;
  }
}

function testEmailIdempotencyHelpers() {
  section("email idempotency helpers");
  assert.equal(paymentEmailKind(0), "initial");
  assert.equal(paymentEmailKind(5000), "weekly");
  const first = publicCheckoutSyncResult({ ok: true, alreadyProcessed: false, paidOff: false });
  const second = publicCheckoutSyncResult({ ok: true, alreadyProcessed: true, paidOff: false });
  assert.equal(first.alreadyProcessed, false);
  assert.equal(second.alreadyProcessed, true);
  assert.equal("email" in first, false);
  assert.equal("customerEmail" in second, false);
}

function testConsentGuardAndBackoff() {
  section("cron consent guard + retry backoff");
  const missing = usableSavedMethod({ consent: null, storedMethodId: "mtd_123" });
  assert.equal(missing.ok, false);

  const unverified = usableSavedMethod({
    consent: { status: "PENDING_VERIFICATION", payment_method: { id: "mtd_123", type: "card" } },
  });
  assert.equal(unverified.ok, false);

  const noMethod = usableSavedMethod({
    consent: { status: "VERIFIED" },
    storedMethodId: null,
  });
  assert.equal(noMethod.ok, false);

  const usable = usableSavedMethod({
    consent: { status: "VERIFIED", payment_method: { id: "mtd_live", type: "card" } },
    storedMethodId: "mtd_stale",
  });
  assert.equal(usable.ok, true);
  if (usable.ok) assert.equal(usable.methodId, "mtd_live");

  const storedFallback = usableSavedMethod({
    consent: { status: "VERIFIED" },
    storedMethodId: "mtd_stored",
  });
  assert.equal(storedFallback.ok, true);

  const cronRun = new Date("2026-12-22T09:00:10.000Z");
  const naivePlus24h = new Date(cronRun.getTime() + 24 * 60 * 60 * 1000);
  const nextDayCron = new Date("2026-12-23T09:00:05.000Z");
  assert.ok(naivePlus24h.getTime() > nextDayCron.getTime(), "old +24h backoff skips the next 09:00 run");

  const retry1 = nextCronRetryAt(cronRun, 1);
  assert.equal(retry1.toISOString(), "2026-12-23T09:00:00.000Z");
  assert.ok(retry1.getTime() <= nextDayCron.getTime());

  const retry2 = nextCronRetryAt(cronRun, 2);
  assert.equal(retry2.toISOString(), "2026-12-24T09:00:00.000Z");

  assert.equal(weekIndexFor(5000, 5000), 2);
  assert.equal(merchantOrderIdForWeek("SLB-MUATGFW9", 2), "SLB-MUATGFW9-W2");
  assert.equal(weeklyChargeRequestId("SLB-MUATGFW9", 2), "slb_SLB-MUATGFW9_W2");
  assert.ok(weeklyChargeRequestId("SLB-MUATGFW9", 2).length <= 64);

  const paused = formatChargeError({
    attempt: MAX_CHARGE_ATTEMPTS,
    message: "No saved payment method on the verified consent",
    paused: true,
    alerted: true,
  });
  assert.equal(isPausedChargeError(paused), true);
  assert.equal(parseChargeAttempt(paused), MAX_CHARGE_ATTEMPTS);
}

function testCronAuth() {
  section("CRON_SECRET header-only timing-safe check");
  const secret = "cron_test_secret_value";
  const url = "https://www.smartlaybuy.com/api/cron/weekly-charges?secret=" + secret;

  assert.equal(
    authorizeCronRequest(new Request(url, { method: "POST" }), secret),
    false,
    "query secret must be rejected",
  );
  assert.equal(
    authorizeCronRequest(
      new Request("https://www.smartlaybuy.com/api/cron/weekly-charges", {
        method: "POST",
        headers: { Authorization: "Bearer wrong_secret_value_xx" },
      }),
      secret,
    ),
    false,
  );
  assert.equal(
    authorizeCronRequest(
      new Request("https://www.smartlaybuy.com/api/cron/weekly-charges", {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      }),
      secret,
    ),
    true,
  );
  assert.equal(
    authorizeCronRequest(
      new Request("https://www.smartlaybuy.com/api/cron/weekly-charges", {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      }),
      "",
    ),
    false,
    "unset CRON_SECRET fails closed",
  );
}

function testRateLimiter() {
  section("login/signup rate limiter");
  resetRateLimitStore();
  const key = "login:email:user@example.test";
  for (let i = 0; i < AUTH_EMAIL_LIMIT; i += 1) {
    const result = takeRateLimit(key, AUTH_EMAIL_LIMIT, AUTH_WINDOW_MS, 1_000 + i);
    assert.equal(result.ok, true);
  }
  const blocked = takeRateLimit(key, AUTH_EMAIL_LIMIT, AUTH_WINDOW_MS, 1_000 + AUTH_EMAIL_LIMIT);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.ok(blocked.retryAfterSec >= 1);

  const later = takeRateLimit(key, AUTH_EMAIL_LIMIT, AUTH_WINDOW_MS, 1_000 + AUTH_WINDOW_MS + 5);
  assert.equal(later.ok, true);
}

function testSyncValidation() {
  section("checkout sync validation + no PII");
  assert.equal(CheckoutSyncBody.safeParse({ orderNumber: "SLB-MUATGFW9" }).success, true);
  assert.equal(CheckoutSyncBody.safeParse({ intentId: "int_sgpdmj7pjhmhoi8zsx8" }).success, true);
  assert.equal(CheckoutSyncBody.safeParse({ orderNumber: "nope" }).success, false);
  assert.equal(CheckoutSyncBody.safeParse({ intentId: "abc" }).success, false);
  assert.equal(CheckoutSyncBody.safeParse({}).success, false);

  const payload = publicCheckoutSyncResult({
    ok: true,
    alreadyProcessed: true,
    paidOff: false,
  });
  const json = JSON.stringify(payload);
  assert.equal(json.includes("email"), false);
  assert.equal(json.includes("address"), false);
}

function testCanonicalUrlAndImages() {
  section("canonical www URL + catalog image allowlist");
  const prev = process.env.NEXT_PUBLIC_APP_URL;
  delete process.env.NEXT_PUBLIC_APP_URL;
  assert.equal(appUrl(), DEFAULT_APP_URL);
  assert.equal(DEFAULT_APP_URL, "https://www.smartlaybuy.com");
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3001/";
  assert.equal(appUrl(), "http://localhost:3001");
  if (prev === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
  else process.env.NEXT_PUBLIC_APP_URL = prev;

  const dataDir = join(process.cwd(), "data");
  let wix = 0;
  let chrisco = 0;
  for (const file of readdirSync(dataDir)) {
    if (!file.endsWith(".json")) continue;
    const text = readFileSync(join(dataDir, file), "utf8");
    for (const url of text.match(/https:\/\/static\.wixstatic\.com[^"\s]+/g) || []) {
      wix += 1;
      assert.match(url, /^https:\/\/static\.wixstatic\.com\/media\//);
      assert.equal(url.includes("?"), false);
    }
    for (const url of text.match(/https:\/\/img\.chrisco\.co\.nz[^"\s]+/g) || []) {
      chrisco += 1;
      assert.match(url, /^https:\/\/img\.chrisco\.co\.nz\/chrisco-nz\//);
    }
  }
  assert.ok(wix > 0);
  assert.equal(chrisco, 0);
}

async function main() {
  await testEmailLoggingAndSkip();
  testEmailIdempotencyHelpers();
  testConsentGuardAndBackoff();
  testCronAuth();
  testRateLimiter();
  testSyncValidation();
  testCanonicalUrlAndImages();
  console.log("\nAll audit follow-up checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
