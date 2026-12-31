"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatedInteger, AnimatedMoney } from "@/components/AnimatedNumber";
import { PressableButton } from "@/components/Pressable";
import { money, weeklyOptionsFor, weeksFor } from "@/lib/money";

type Props = {
  priceCents: number;
  productSlug: string;
  productName: string;
  /** Card-style: price + pills only, no checkout CTA */
  compact?: boolean;
  /** Show continue-to-checkout (product / checkout pages) */
  showCheckoutCta?: boolean;
};

export function WeeklyCalculator({
  priceCents,
  productSlug,
  productName,
  compact = false,
  showCheckoutCta = false,
}: Props) {
  const options = useMemo(() => weeklyOptionsFor(priceCents), [priceCents]);
  const [weeklyCents, setWeeklyCents] = useState(options[0]?.weeklyCents ?? 2000);

  const selected = options.find((o) => o.weeklyCents === weeklyCents) ?? options[0];
  const weeks = selected ? selected.weeks : weeksFor(priceCents, weeklyCents);

  if (!options.length) {
    return (
      <p className="text-xs text-[var(--muted)]">
        Total {money(priceCents)} — contact us to arrange a payment plan.
      </p>
    );
  }

  const checkoutHref = `/cart?product=${encodeURIComponent(productSlug)}&weekly=${weeklyCents / 100}`;

  return (
    <div className={compact ? "space-y-2" : "space-y-4"}>
      <div>
        <p
          className={`font-extrabold leading-none text-[var(--accent)] ${
            compact ? "text-2xl" : "text-4xl"
          }`}
        >
          <AnimatedMoney cents={weeklyCents} className="animated-number" />
        </p>
        <p
          className={`mt-1 font-bold uppercase tracking-wide text-[var(--muted)] ${
            compact ? "text-xs" : "text-sm"
          }`}
        >
          per week
        </p>
        <p className={`mt-1 text-[var(--muted)] ${compact ? "text-xs" : "text-sm"}`}>
          ~<AnimatedInteger value={weeks} /> weeks · Total <AnimatedMoney cents={priceCents} />
          {!compact ? " incl. GST" : ""}
        </p>
      </div>

      <div>
        {!compact && <p className="mb-2 text-sm font-bold">Weekly amount calculator</p>}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Weekly payment amount">
          {options.map((o) => {
            const active = o.weeklyCents === weeklyCents;
            return (
              <PressableButton
                key={o.weeklyCents}
                type="button"
                onClick={() => setWeeklyCents(o.weeklyCents)}
                aria-pressed={active}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                  active
                    ? "border border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--accent)]"
                    : "border border-dashed border-[var(--line)] bg-transparent text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--accent)]"
                } ${compact ? "text-xs px-2.5 py-1" : ""}`}
              >
                <AnimatedMoney cents={o.weeklyCents} />
                /wk
              </PressableButton>
            );
          })}
        </div>
        {!compact && (
          <p className="mt-2 text-xs text-[var(--muted)]">
            Choosing a higher weekly amount shortens your plan. Total stays <AnimatedMoney cents={priceCents} />.
          </p>
        )}
      </div>

      {showCheckoutCta && (
        <Link
          href={checkoutHref}
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)]"
        >
          Continue to checkout · <AnimatedMoney cents={weeklyCents} />
          /wk
        </Link>
      )}

      {showCheckoutCta && (
        <p className="text-xs text-[var(--muted)]">
          You’ll confirm {productName} and your weekly amount at checkout. No payment on this page.
        </p>
      )}
    </div>
  );
}
