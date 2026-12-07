import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How laybuy works",
  description:
    "Genuine NZ layby from Smart Laybuy. We deliver after 10 prompt weekly payments, or you can buy now at the full listed price. Kiwi-owned, with NZ-wide shipping.",
};

export default function LaybuyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Smartlaybuy</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Pay weekly. We deliver after 10 prompt payments.
      </h1>
      <div className="mt-8 space-y-6 text-[var(--muted)]">
        <p>
          Smart Laybuy is genuine layby — not buy-now-pay-later. There is no credit check to get started. Choose a
          weekly amount from $20. We deliver the item after 10 prompt weekly payments. You can also buy now at the full
          listed price. We ship NZ-wide.
        </p>
        <ol className="list-decimal space-y-3 pl-5 text-[var(--ink)]">
          <li>Pick your item, then start laybuy or buy now at the full listed price.</li>
          <li>On laybuy, pay weekly from $20 with Airwallex.</li>
          <li>Track your agreement in your account. Pay early anytime.</li>
          <li>We deliver after 10 prompt weekly payments. NZ-wide shipping is available.</li>
        </ol>
        <p className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm text-[var(--ink)]">
          Smart Laybuy is Kiwi-owned, has been operating for 11 years, and customer service is based in New Zealand.
          No interest is added to the listed price. Delivery, cancellation, storage, and redelivery charges can apply
          as set out in our Terms. Our Terms also allow a creditworthiness check where the law permits.
        </p>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/shop"
          className="inline-flex h-12 items-center rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-white"
        >
          Browse products
        </Link>
        <Link
          href="/legal/terms"
          className="inline-flex h-12 items-center rounded-full border border-[var(--line)] px-6 text-sm font-semibold"
        >
          Read the terms
        </Link>
      </div>
    </div>
  );
}
