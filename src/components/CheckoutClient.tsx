"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CatalogImage } from "@/components/CatalogImage";
import { useCart } from "@/components/CartProvider";
import { pricesDiffer } from "@/lib/cart-pricing";
import { money, weeksFor, WEEKLY_AMOUNT_CENTS } from "@/lib/money";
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

type Props = {
  /** Kept for backward compat; recurring checkout no longer uses one-off payment links */
  payLinks?: Partial<Record<20 | 50 | 80 | 100, string>>;
  buyNow?: boolean;
};

export function CheckoutClient({ buyNow = false }: Props) {
  const { items, ready, removeItem, totalCents, count, clear, updatePrices } = useCart();
  const [weeklyCents, setWeeklyCents] = useState(2000);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pricesUpdated, setPricesUpdated] = useState(false);
  const priceSyncStarted = useRef(false);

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

  async function startRecurringCheckout() {
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError("Enter your name and email to continue.");
      return;
    }
    setBusy(true);
    try {
      const listed = await fetchListedPrices(items.map((item) => item.slug));
      if (listed && pricesDiffer(items, listed)) {
        updatePrices(listed);
        setPricesUpdated(true);
        setBusy(false);
        return;
      }

      const res = await fetch("/api/checkout/recurring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          weeklyCents: activeWeekly,
          items: items.map((i) => ({
            slug: i.slug,
            name: i.name,
            priceCents: i.priceCents,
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

      const { init } = await import("@airwallex/components-sdk");
      const airwallex = await init({
        env: data.env === "prod" ? "prod" : "demo",
        enabledElements: ["payments"],
      });
      if (!airwallex.payments) {
        throw new Error("Airwallex payments module failed to load. Refresh and try again.");
      }

      // Clears local cart after handing off to Airwallex
      clear();

      await airwallex.payments.redirectToCheckout({
        intent_id: data.intentId,
        client_secret: data.clientSecret,
        currency: data.currency || "NZD",
        country_code: data.countryCode || "NZ",
        successUrl: data.successUrl,
        payment_consent: data.paymentConsent as import("@airwallex/components-sdk").Payment.PaymentConsentOptions | undefined,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setBusy(false);
    }
  }

  if (!ready) {
    return <p className="text-sm text-[var(--muted)]">Loading cart…</p>;
  }

  if (!items.length) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--line)] bg-white p-8 text-center">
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
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="overflow-hidden rounded-[var(--radius)] border border-[var(--line)] bg-white">
        <div className="border-b border-[var(--line)] px-4 py-3 sm:px-5">
          <h2 className="text-lg font-extrabold">
            Your items <span className="font-semibold text-[var(--muted)]">({count})</span>
          </h2>
        </div>
        <ul className="divide-y divide-[var(--line)]">
          {items.map((item) => (
            <li key={item.slug} className="flex gap-3 p-4 sm:gap-4 sm:p-5">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--surface)]">
                <CatalogImage src={item.imageUrl} alt={item.name} eager className="h-full w-full p-2" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{item.brand}</p>
                <Link
                  href={`/product/${canonicalStoredSlug(item.brand, item.slug)}`}
                  className="mt-0.5 block text-sm font-bold leading-snug hover:text-[var(--primary)]"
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
                className="self-start text-xs font-semibold text-[var(--muted)] hover:text-[var(--primary)]"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit space-y-4">
        <div
          className={`rounded-[var(--radius)] border bg-white p-4 sm:p-5 ${
            buyNow ? "border-[var(--primary)]" : "border-[var(--line)]"
          }`}
        >
          <h2 className="text-lg font-extrabold">Buy now</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Pay the full listed price today. NZ-wide shipping. This does not start a weekly laybuy.
          </p>
          <p className="mt-3 text-2xl font-extrabold">{money(totalCents)}</p>
          <a
            href={`mailto:info@smartlaybuy.com?subject=${encodeURIComponent("Buy now at the full listed price")}&body=${encodeURIComponent(
              `Kia ora,\n\nI would like to buy now at the full listed price:\n${items
                .map((item) => `- ${item.name} × ${item.qty} — ${money(item.priceCents * item.qty)}`)
                .join("\n")}\n\nTotal: ${money(totalCents)}\n`,
            )}`}
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full border border-[var(--ink)] px-6 text-sm font-bold uppercase tracking-wide text-[var(--ink)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            Email to buy now
          </a>
          <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
            Or call <a href="tel:098898537" className="font-semibold text-[var(--ink)]">09 889 8537</a>
          </p>
        </div>

        <div className="rounded-[var(--radius)] border border-[var(--line)] bg-white p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">Laybuy weekly plan</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          First payment today, then automatic weekly instalments. We deliver after 10 prompt weekly payments. Card is
          saved with your consent.
        </p>

        <div className="mt-4 space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
            Full name
            <input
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
                <button
                  key={o.weeklyCents}
                  type="button"
                  onClick={() => setWeeklyCents(o.weeklyCents)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--primary)] text-white"
                      : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                  }`}
                >
                  {money(o.weeklyCents)}/wk
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 space-y-2 border-t border-[var(--line)] pt-4 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">Per week</span>
            <span className="text-xl font-extrabold text-[var(--primary)]">{money(activeWeekly)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">Plan length</span>
            <span className="font-bold">~{weeks} weeks</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">Billing</span>
            <span className="font-bold">Recurring weekly</span>
          </div>
          <div className="flex justify-between gap-3 border-t border-[var(--line)] pt-3">
            <span className="font-bold">Total</span>
            <span className="font-extrabold">{money(totalCents)}</span>
          </div>
        </div>

        {error ? <p className="mt-3 text-sm font-semibold text-[var(--primary)]">{error}</p> : null}

        <button
          type="button"
          disabled={busy}
          onClick={() => void startRecurringCheckout()}
          className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
        >
          {busy ? "Redirecting…" : `Start recurring · ${money(activeWeekly)}/wk`}
        </button>
        <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
          Opens Airwallex secure checkout. You authorise Smart Laybuy Limited to charge {money(activeWeekly)} weekly
          for ~{weeks} weeks (installment consent).
        </p>

        <Link href="/shop" className="mt-4 block text-center text-sm font-bold text-[var(--primary)] hover:underline">
          ← Back to store
        </Link>
        </div>
      </aside>
    </div>
  );
}
