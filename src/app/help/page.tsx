import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about Smart Laybuy Limited — how layby works, payments, delivery and more.",
};

const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: "How do we work?",
    a: (
      <>
        <p>
          Select the product you want and create your account with{" "}
          <strong className="text-[var(--ink)]">Smart Laybuy Limited</strong>. Choose a weekly amount from $20, make
          payments securely (Airwallex). On laybuy we deliver the product after 10 prompt weekly payments. You can also
          buy now at the full listed price. NZ-wide shipping is available.
        </p>
        <p className="mt-3">
          No interest is added to the listed price. Delivery, cancellation, storage, and redelivery charges can apply
          as set out in our Terms. We do not run a credit check to start a laybuy. Our Terms allow a creditworthiness
          assessment where the law permits. You can cancel at any time before delivery of the product (a cancellation
          fee may apply under our Terms where allowed).
        </p>
        <p className="mt-3">
          You can also increase or decrease your weekly payments by contacting our team. We understand circumstances
          change, so we aim to stay flexible.
        </p>
      </>
    ),
  },
  {
    q: "Do you run a credit check?",
    a: (
      <p>
        Smartlaybuy from <strong className="text-[var(--ink)]">Smart Laybuy Limited</strong> is genuine layby — not
        buy-now-pay-later credit. We do not run a credit check to get you started. Our Terms allow us to assess
        creditworthiness where the law permits.
      </p>
    ),
  },
  {
    q: "How does delivery work?",
    a: (
      <p>
        On laybuy, we deliver after you have made 10 prompt weekly payments. You can also buy now at the full listed
        price. NZ-wide shipping is available. You will receive confirmation and tracking details so you can follow
        your order to your door. Delivery, redelivery, and storage charges can apply as set out in our Terms and your
        agreement.
      </p>
    ),
  },
  {
    q: "How can I place an order?",
    a: (
      <p>
        Browse our shop, open a product, and start Smartlaybuy. If you are new,{" "}
        <Link href="/signup" className="font-semibold text-[var(--primary)] hover:underline">
          create an account
        </Link>{" "}
        first — we will email your Smartlaybuy agreement and paperwork. Then choose your weekly amount and complete
        payment setup.
      </p>
    ),
  },
  {
    q: "Need your delivery ASAP?",
    a: (
      <>
        <p>
          If you want to increase or decrease your weekly payments, contact{" "}
          <strong className="text-[var(--ink)]">Smart Laybuy Limited</strong> at{" "}
          <a href="mailto:info@smartlaybuy.com" className="font-semibold text-[var(--primary)] hover:underline">
            info@smartlaybuy.com
          </a>{" "}
          or call{" "}
          <a href="tel:098898537" className="font-semibold text-[var(--primary)] hover:underline">
            09 889 8537
          </a>
          .
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>
            <strong className="text-[var(--ink)]">Increase payments</strong> — put more toward the item each week.
          </li>
          <li>
            <strong className="text-[var(--ink)]">Decrease payments</strong> — a smaller weekly amount, down to our $20
            minimum.
          </li>
        </ul>
        <p className="mt-3">
          On laybuy we deliver after 10 prompt weekly payments. No interest is added to the listed price. You can also
          buy now at the full listed price.
        </p>
      </>
    ),
  },
  {
    q: "When do my payments come out?",
    a: (
      <p>
        Payments are processed securely via Airwallex on the schedule you choose (typically weekly). You can contact us
        if you need to change your payment day where possible.
      </p>
    ),
  },
  {
    q: "What happens if I miss a payment?",
    a: (
      <p>
        If you miss a payment, your layby term is extended to cover that missed instalment. Your total amount payable
        does not increase because of a missed payment, and we do not charge default fees for a missed instalment. Please
        contact us early if you are struggling so we can help.
      </p>
    ),
  },
  {
    q: "How do I update my contract details?",
    a: (
      <p>
        Email{" "}
        <a href="mailto:info@smartlaybuy.com" className="font-semibold text-[var(--primary)] hover:underline">
          info@smartlaybuy.com
        </a>{" "}
        with your name, agreement number (if you have it), and the details to update. Our team at{" "}
        <strong className="text-[var(--ink)]">Smart Laybuy Limited</strong> will assist you.
      </p>
    ),
  },
  {
    q: "What happens if my product breaks?",
    a: (
      <p>
        Contact us as soon as possible at{" "}
        <a href="mailto:info@smartlaybuy.com" className="font-semibold text-[var(--primary)] hover:underline">
          info@smartlaybuy.com
        </a>
        . Your rights under the Consumer Guarantees Act still apply, and manufacturer warranties are passed on where
        available. See also our{" "}
        <Link href="/legal/terms" className="font-semibold text-[var(--primary)] hover:underline">
          Terms and Conditions of Sale
        </Link>
        .
      </p>
    ),
  },
  {
    q: "How do I make a complaint?",
    a: (
      <p>
        You can make a complaint anytime by emailing{" "}
        <a href="mailto:info@smartlaybuy.com" className="font-semibold text-[var(--primary)] hover:underline">
          info@smartlaybuy.com
        </a>{" "}
        or calling{" "}
        <a href="tel:098898537" className="font-semibold text-[var(--primary)] hover:underline">
          09 889 8537
        </a>
        . Please include your name, contact details, agreement or order reference, and a clear description of the issue.
        We will respond as soon as we can.
      </p>
    ),
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">Smart Laybuy Limited</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Frequently Asked Questions</h1>
      <p className="mt-3 text-[var(--muted)]">
        Common questions about how Smartlaybuy works — payments, delivery, and your agreement with Smart Laybuy Limited.
      </p>

      <div className="mt-8 space-y-3">
        {FAQS.map((item, i) => (
          <details
            key={item.q}
            open={i === 0}
            className="rounded-[var(--radius)] border border-[var(--line)] bg-white p-4"
          >
            <summary className="cursor-pointer text-base font-bold text-[var(--ink)]">{item.q}</summary>
            <div className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{item.a}</div>
          </details>
        ))}
      </div>

      <section className="mt-12 rounded-[var(--radius)] bg-[var(--navy)] px-6 py-8 text-white">
        <h2 className="text-xl font-extrabold">Still have questions?</h2>
        <p className="mt-2 text-sm text-white/80">
          Contact Smart Laybuy Limited and we will get back to you as soon as we can.
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
          <a
            href="mailto:info@smartlaybuy.com"
            className="inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-5 hover:bg-[var(--primary-hover)]"
          >
            info@smartlaybuy.com
          </a>
          <Link
            href="/contact"
            className="inline-flex h-10 items-center rounded-full border border-white/30 px-5 hover:bg-white/10"
          >
            Contact form
          </Link>
          <a
            href="tel:098898537"
            className="inline-flex h-10 items-center rounded-full border border-white/30 px-5 hover:bg-white/10"
          >
            09 889 8537
          </a>
        </div>
      </section>
    </div>
  );
}
