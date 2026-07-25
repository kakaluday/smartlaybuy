import Link from "next/link";

export default function LaybuyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">FlexiLaybuy</p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold">
        Pay weekly. Take it home when it&apos;s paid.
      </h1>
      <div className="mt-8 space-y-6 text-[var(--muted)]">
        <p>
          FlexiLaybuy is genuine layby — not buy-now-pay-later credit. You choose a weekly amount from $20,
          pay toward your item, and we ship when the final payment clears.
        </p>
        <ol className="list-decimal space-y-3 pl-5 text-[var(--ink)]">
          <li>Pick your gadget and weekly amount.</li>
          <li>Pay securely with Airwallex (card / supported methods).</li>
          <li>Track your contract in your account. Pay early anytime.</li>
          <li>When it&apos;s paid off, we ship NZ-wide.</li>
        </ol>
        <p className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm text-[var(--ink)]">
          No credit check. No interest. You only ever pay the price of the item.
        </p>
      </div>
      <Link
        href="/shop"
        className="mt-10 inline-flex h-12 items-center rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-white"
      >
        Browse products
      </Link>
    </div>
  );
}
