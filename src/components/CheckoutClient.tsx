"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { money, weeksFor, WEEKLY_AMOUNT_CENTS } from "@/lib/money";

type Props = {
  /** Kept for backward compat; recurring checkout no longer uses one-off payment links */
  payLinks?: Partial<Record<20 | 50 | 80 | 100, string>>;
};

export function CheckoutClient(_props: Props) {
  const { items, ready, removeItem, totalCents, count, clear } = useCart();
  const [weeklyCents, setWeeklyCents] = useState(2000);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const data = (await res.json()) as {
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
        <p className="mt-2 text-sm text-[var(--muted)]">Add a product, then choose your weekly amount here.</p>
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
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-20 w-20 shrink-0 rounded-xl bg-[var(--surface)] object-contain p-2"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{item.brand}</p>
                <Link
                  href={`/product/${item.slug}`}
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

      <aside className="h-fit rounded-[var(--radius)] border border-[var(--line)] bg-white p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">Recurring weekly plan</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          First payment today, then automatic weekly instalments until the total is paid. Card is saved with your consent.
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
      </aside>
    </div>
  );
}
