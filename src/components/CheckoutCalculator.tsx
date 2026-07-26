"use client";

import { useMemo, useState } from "react";
import { money, weeklyOptionsFor, weeksFor } from "@/lib/money";

type Props = {
  priceCents: number;
  productSlug: string;
  productName: string;
  initialWeeklyCents?: number;
};

export function CheckoutCalculator({
  priceCents,
  productSlug,
  productName,
  initialWeeklyCents = 2000,
}: Props) {
  const options = useMemo(() => weeklyOptionsFor(priceCents), [priceCents]);
  const defaultWeekly =
    options.find((o) => o.weeklyCents === initialWeeklyCents)?.weeklyCents ?? options[0]?.weeklyCents ?? 2000;
  const [weeklyCents, setWeeklyCents] = useState(defaultWeekly);

  const weeks = weeksFor(priceCents, weeklyCents);
  const selected = options.find((o) => o.weeklyCents === weeklyCents);

  if (!options.length) {
    return <p className="text-sm text-[var(--muted)]">Contact us to arrange payment for this item.</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-bold">Weekly amount</p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Tap an option — weeks update automatically. Total stays {money(priceCents)}.
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Weekly payment amount">
          {options.map((o) => {
            const active = o.weeklyCents === weeklyCents;
            return (
              <button
                key={o.weeklyCents}
                type="button"
                onClick={() => setWeeklyCents(o.weeklyCents)}
                aria-pressed={active}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "border border-[var(--primary)] bg-[var(--primary)] text-white"
                    : "border border-dashed border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                }`}
              >
                {money(o.weeklyCents)}/wk
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-[var(--radius)] bg-[var(--surface)] p-4">
        <p className="text-3xl font-extrabold text-[var(--primary)]">{money(weeklyCents)}</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">per week</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-[var(--muted)]">Plan length</dt>
            <dd className="font-extrabold text-[var(--ink)]">~{weeks} weeks</dd>
          </div>
          <div>
            <dt className="text-[var(--muted)]">Total (fixed)</dt>
            <dd className="font-extrabold text-[var(--ink)]">{money(priceCents)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[var(--muted)]">Summary</dt>
            <dd className="font-semibold text-[var(--ink)]">
              {money(weeklyCents)} × ~{weeks} weeks = {money(priceCents)} for {productName}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-[var(--radius)] border border-dashed border-[var(--line)] p-4 text-sm text-[var(--muted)]">
        <p className="font-semibold text-[var(--ink)]">Payment next</p>
        <p className="mt-1">
          Airwallex checkout will collect your first {money(weeklyCents)} instalment here once payment methods are
          enabled on the account. Your selection ({selected ? money(selected.weeklyCents) : money(weeklyCents)}/wk) is
          ready for product <span className="font-mono text-[var(--ink)]">{productSlug}</span>.
        </p>
      </div>
    </div>
  );
}
