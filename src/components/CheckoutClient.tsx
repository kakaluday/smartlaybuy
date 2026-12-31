"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatedInteger, AnimatedMoney } from "@/components/AnimatedNumber";
import { CatalogImage } from "@/components/CatalogImage";
import { useCart } from "@/components/CartProvider";
import { PressableButton } from "@/components/Pressable";
import { pricesDiffer } from "@/lib/cart-pricing";
import { LAYBUY_CONSENT_TEXT } from "@/lib/terms";
import { money, weeksFor, WEEKLY_AMOUNT_CENTS } from "@/lib/money";
import { sanitizeCustomerFacingBrand } from "@/lib/sanitize-chrisco-wording";
import { canonicalStoredSlug } from "@/lib/slug";

async function fetchListedPrices(slugs: string[]) {
  const params = new URLSearchParams({ slugs: slugs.join(",") });
  const res = await fetch(`/api/cart/prices?${params.toString()}`);
  if (!res.ok) return null;
  const data = (await res.json()) as { items?: { slug: string; priceCents: number }[] };
  if (!Array.isArray(data.items)) return null;
  return data.items.filter(
    (item): item is { slug: string; priceCents: number } =>
      !!item && typeof item.slug === "string" && Number.isInteger(item.priceCents) && item.priceCents > 0,
  );
}

export type LaybuyCheckoutSession =
  | { signedIn: false }
  | {
      signedIn: true;
      name: string;
      email: string;
      profileComplete: boolean;
      missingFields: string[];
    };

type Props = {
  buyNow?: boolean;
  laybuySession?: LaybuyCheckoutSession;
};

type CheckoutKind = "buy-now" | "laybuy";

export function CheckoutClient({ buyNow = false, laybuySession = { signedIn: false } }: Props) {
  const { items, ready, removeItem, totalCents, count, clear, updatePrices } = useCart();
  const [weeklyCents, setWeeklyCents] = useState(2000);
  const [name, setName] = useState(laybuySession.signedIn ? laybuySession.name : "");
  const [email, setEmail] = useState(laybuySession.signedIn ? laybuySession.email : "");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState<CheckoutKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<CheckoutKind | null>(null);
  const [pricesUpdated, setPricesUpdated] = useState(false);
  const priceSyncStarted = useRef(false);
  const buyNowPanelRef = useRef<HTMLDivElement>(null);
  const buyNowNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!ready || items.length === 0 || priceSyncStarted.current) return;
    priceSyncStarted.current = true;
    const snapshot = items;
    let cancelled = false;
    void (async () => {
      try {
        const listed = await fetchListedPrices(snapshot.map((item) => item.slug));
        if (cancelled || !listed || !pricesDiffer(snapshot, listed)) return;
        updatePrices(listed);
        setPricesUpdated(true);
      } catch {
        // Checkout still charges the database price.
      }
    })();
    return () => {
      cancelled = true;
      priceSyncStarted.current = false;
    };
  }, [ready, items, updatePrices]);

  useEffect(() => {
    if (!buyNow || !ready || items.length === 0) return;
    buyNowPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    buyNowNameRef.current?.focus();
  }, [buyNow, ready, items.length]);

  const options = useMemo(() => {
    if (totalCents <= 0) return [];
    return WEEKLY_AMOUNT_CENTS.filter((w) => w < totalCents).map((w) => ({
      weeklyCents: w,
      weeks: weeksFor(totalCents, w),
    }));
  }, [totalCents]);

  const activeWeekly =
    options.find((o) => o.weeklyCents === weeklyCents)?.weeklyCents ?? options[0]?.weeklyCents ?? 2000;
  const weeks = weeksFor(totalCents, activeWeekly);

  async function refreshCartPrices() {
    const listed = await fetchListedPrices(items.map((item) => item.slug));
    if (listed && pricesDiffer(items, listed)) {
      updatePrices(listed);
      setPricesUpdated(true);
      return false;
    }
    return true;
  }

  async function redirectToAirwallex(opts: {
    env?: "demo" | "prod";
    intentId: string;
    clientSecret: string;
    currency?: string;
    countryCode?: string;
    successUrl?: string;
    paymentConsent?: Record<string, unknown>;
  }) {
    const { init } = await import("@airwallex/components-sdk");
    const airwallex = await init({
      env: opts.env === "prod" ? "prod" : "demo",
      enabledElements: ["payments"],
    });
    if (!airwallex.payments) {
      throw new Error("Airwallex payments module failed to load. Refresh and try again.");
    }

    // Clears local cart after handing off to Airwallex
    clear();

    if (opts.paymentConsent) {
      await airwallex.payments.redirectToCheckout({
        intent_id: opts.intentId,
        client_secret: opts.clientSecret,
        currency: opts.currency || "NZD",
        country_code: opts.countryCode || "NZ",
        successUrl: opts.successUrl,
        payment_consent: opts.paymentConsent as unknown as import("@airwallex/components-sdk").Payment.PaymentConsentOptions,
      });
      return;
    }

    await airwallex.payments.redirectToCheckout({
      mode: "payment",
      intent_id: opts.intentId,
      client_secret: opts.clientSecret,
      currency: opts.currency || "NZD",
      country_code: opts.countryCode || "NZ",
      successUrl: opts.successUrl,
    });
  }

  async function startBuyNowCheckout() {
    setError(null);
    setErrorKind("buy-now");
    if (!name.trim() || !email.trim()) {
      setError("Enter your name and email to continue.");
      return;
    }
    setBusy("buy-now");
    try {
      if (!(await refreshCartPrices())) {
        setBusy(null);
        return;
      }

      const res = await fetch("/api/checkout/buy-now", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          items: items.map((i) => ({
            slug: i.slug,
            qty: i.qty,
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: unknown;
        intentId?: string;
        clientSecret?: string;
        currency?: string;
        countryCode?: string;
        env?: "demo" | "prod";
        successUrl?: string;
      };
      if (!res.ok || !data.intentId || !data.clientSecret) {
        throw new Error(typeof data.error === "string" ? data.error : "Could not start Buy Now checkout. Try again.");
      }

      await redirectToAirwallex({
        env: data.env,
        intentId: data.intentId,
        clientSecret: data.clientSecret,
        currency: data.currency,
        countryCode: data.countryCode,
        successUrl: data.successUrl,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setBusy(null);
    }
  }

  async function startRecurringCheckout() {
    setError(null);
    setErrorKind("laybuy");
    if (!laybuySession.signedIn) {
      setError("Create an account or sign in to start laybuy.");
      return;
    }
    if (!laybuySession.profileComplete) {
      setError("Complete your account profile before starting laybuy.");
      return;
    }
    if (!termsAccepted) {
      setError("You must accept the Terms and Privacy Policy to start laybuy.");
      return;
    }
    setBusy("laybuy");
    try {
      if (!(await refreshCartPrices())) {
        setBusy(null);
        return;
      }

      const res = await fetch("/api/checkout/recurring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weeklyCents: activeWeekly,
          termsAccepted: true,
          items: items.map((i) => ({
            slug: i.slug,
            qty: i.qty,
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: unknown;
        intentId?: string;
        clientSecret?: string;
        currency?: string;
        countryCode?: string;
        env?: "demo" | "prod";
        successUrl?: string;
        paymentConsent?: Record<string, unknown>;
      };
      if (!res.ok || !data.intentId || !data.clientSecret) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Could not start recurring checkout. Try again.",
        );
      }

      await redirectToAirwallex({
        env: data.env,
        intentId: data.intentId,
        clientSecret: data.clientSecret,
        currency: data.currency,
        countryCode: data.countryCode,
        successUrl: data.successUrl,
        paymentConsent: data.paymentConsent,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setBusy(null);
    }
  }

  if (!ready) {
    return <p className="text-sm text-[var(--muted)]">Loading cart…</p>;
  }

  if (!items.length) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--line)] glass-panel p-8 text-center">
        <h2 className="text-xl font-extrabold">Your cart is empty</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Add a product, then laybuy it or buy it now at the full listed price.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)]"
        >
          Back to store
        </Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="overflow-hidden rounded-[var(--radius)] border border-[var(--line)] glass-panel">
        <div className="border-b border-[var(--line)] px-4 py-3 sm:px-5">
          <h2 className="text-lg font-extrabold">
            Your items <span className="font-semibold text-[var(--muted)]">(<AnimatedInteger value={count} />)</span>
          </h2>
        </div>
        <ul className="divide-y divide-[var(--line)]">
          {items.map((item) => (
            <li key={item.slug} className="flex gap-3 p-4 sm:gap-4 sm:p-5">
              <div className="media-well h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <CatalogImage key={item.imageUrl} src={item.imageUrl} alt={item.name} eager className="h-full w-full p-2" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{sanitizeCustomerFacingBrand(item.brand)}</p>
                <Link
                  href={`/product/${canonicalStoredSlug(item.brand, item.slug)}`}
                  className="mt-0.5 block text-sm font-bold leading-snug hover:text-[var(--accent)]"
                >
                  {item.name}
                </Link>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {money(item.priceCents)}
                  {item.qty > 1 ? ` × ${item.qty}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.slug)}
                className="self-start text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)]"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit space-y-4">
        <div
          ref={buyNowPanelRef}
          className={`rounded-[var(--radius)] border glass-panel p-4 sm:p-5 ${
            buyNow
              ? "border-[var(--primary)] bg-[var(--primary-soft)] ring-2 ring-[var(--primary)]"
              : "border-[var(--line)]"
          }`}
        >
          {buyNow ? (
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">
              Selected · pay the full price
            </p>
          ) : null}
          <h2 className="text-lg font-extrabold">Buy now</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Pay the full listed price today. NZ-wide shipping. This does not start a weekly laybuy. Guest checkout —
            no account needed.
          </p>
          <p className="mt-3 text-2xl font-extrabold">
            <AnimatedMoney cents={totalCents} className="animated-number" />
          </p>

          <div className="mt-4 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
              Full name
              <input
                ref={buyNowNameRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 h-10 w-full rounded-full border-0 bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--ink)] outline-none"
                placeholder="Jane Smith"
                autoComplete="name"
              />
            </label>
            <label className="block text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-10 w-full rounded-full border-0 bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--ink)] outline-none"
                placeholder="you@email.com"
                autoComplete="email"
              />
            </label>
          </div>

          {error && errorKind === "buy-now" ? <p className="note-error mt-3">{error}</p> : null}

          <PressableButton
            type="button"
            disabled={busy !== null}
            onClick={() => void startBuyNowCheckout()}
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
          >
            {busy === "buy-now" ? "Redirecting…" : `Buy now — Pay ${money(totalCents)}`}
          </PressableButton>
          <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
            Opens Airwallex secure checkout for a one-time full payment.
          </p>
          <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
            Or call <a href="tel:098898537" className="font-semibold text-[var(--ink)]">09 889 8537</a>
          </p>
        </div>

        <div
          className={`rounded-[var(--radius)] border glass-panel p-4 sm:p-5 ${
            buyNow ? "border-[var(--line)]" : "border-[var(--primary)] bg-[var(--primary-soft)] ring-2 ring-[var(--primary)]"
          }`}
        >
        {!buyNow ? (
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">
            Selected · weekly laybuy
          </p>
        ) : null}
        <h2 className="text-lg font-extrabold">Laybuy weekly plan</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          First payment today, then automatic weekly instalments. Card is
          saved with your consent. An account is required for laybuy.
        </p>

        {!laybuySession.signedIn ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-[var(--muted)]">
              Create an account to start laybuy. Buy Now above stays open for guest checkout.
            </p>
            <Link
              href="/signup?next=/cart"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)]"
            >
              Create account to start laybuy
            </Link>
            <Link
              href="/login?next=/cart"
              className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[var(--line)] px-5 text-sm font-bold hover:border-[var(--primary)]"
            >
              Sign in
            </Link>
          </div>
        ) : !laybuySession.profileComplete ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-[var(--muted)]">
              Your account is missing {laybuySession.missingFields.join(", ")}. Complete your profile before starting
              laybuy.
            </p>
            <Link
              href="/account"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)]"
            >
              Complete account profile
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-4 text-sm">
              Signed in as <strong>{laybuySession.name}</strong>
              <span className="block text-xs text-[var(--muted)]">{laybuySession.email}</span>
            </p>

            {pricesUpdated ? (
              <p role="status" className="mt-4 text-sm font-semibold">
                Prices updated.
              </p>
            ) : null}

            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Payment amount</p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Weekly payment amount">
                {options.map((o) => {
                  const active = o.weeklyCents === activeWeekly;
                  return (
                    <PressableButton
                      key={o.weeklyCents}
                      type="button"
                      onClick={() => setWeeklyCents(o.weeklyCents)}
                      aria-pressed={active}
                      className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                        active
                          ? "bg-[var(--primary)] text-white"
                          : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--accent)]"
                      }`}
                    >
                      {money(o.weeklyCents)}/wk
                    </PressableButton>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-[var(--line)] pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">Per week</span>
                <span className="text-xl font-extrabold text-[var(--accent)]">
                  <AnimatedMoney cents={activeWeekly} className="animated-number" />
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">Plan length</span>
                <span className="font-bold">
                  ~<AnimatedInteger value={weeks} /> weeks
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[var(--muted)]">Billing</span>
                <span className="font-bold">Recurring weekly</span>
              </div>
              <div className="flex justify-between gap-3 border-t border-[var(--line)] pt-3">
                <span className="font-bold">Total</span>
                <span className="font-extrabold">
                  <AnimatedMoney cents={totalCents} className="animated-number" />
                </span>
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 size-4 accent-[var(--primary)]"
              />
              <span>
                {LAYBUY_CONSENT_TEXT}{" "}
                <Link href="/legal/terms" className="font-semibold text-[var(--accent)] underline">
                  Terms
                </Link>
                {" · "}
                <Link href="/legal/privacy" className="font-semibold text-[var(--accent)] underline">
                  Privacy Policy
                </Link>
              </span>
            </label>

            {error && errorKind === "laybuy" ? <p className="note-error mt-3">{error}</p> : null}

            <PressableButton
              type="button"
              disabled={busy !== null}
              onClick={() => void startRecurringCheckout()}
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              {busy === "laybuy" ? "Redirecting…" : `Start recurring · ${money(activeWeekly)}/wk`}
            </PressableButton>
            <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
              Opens Airwallex secure checkout. You authorise Smart Laybuy Limited to charge {money(activeWeekly)} weekly
              for ~{weeks} weeks (installment consent).
            </p>
          </>
        )}

        <Link href="/shop" className="mt-4 block text-center text-sm font-bold text-[var(--accent)] hover:underline">
          ← Back to store
        </Link>
        </div>
      </aside>
    </div>
  );
}
