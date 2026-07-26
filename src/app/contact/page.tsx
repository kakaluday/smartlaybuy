import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact Smart Laybuy Limited — email info@smartlaybuy.com or call 09 889 8537.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">Smart Laybuy Limited</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Contact Us</h1>
      <p className="mt-3 text-[var(--muted)]">
        Send us a message and we&apos;ll get back to you as soon as we can. Submitting opens an email to{" "}
        <a href="mailto:info@smartlaybuy.com" className="font-semibold text-[var(--primary)] hover:underline">
          info@smartlaybuy.com
        </a>
        .
      </p>

      <div className="mt-8 grid gap-8 sm:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[var(--radius)] border border-[var(--line)] bg-white p-5 sm:p-6">
          <ContactForm />
        </div>

        <aside className="space-y-4">
          <div className="rounded-[var(--radius)] bg-[var(--surface)] p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Email</p>
            <a
              href="mailto:info@smartlaybuy.com"
              className="mt-1 block text-lg font-bold text-[var(--primary)] hover:underline"
            >
              info@smartlaybuy.com
            </a>
          </div>
          <div className="rounded-[var(--radius)] bg-[var(--surface)] p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Phone</p>
            <a href="tel:098898537" className="mt-1 block text-lg font-bold text-[var(--ink)] hover:text-[var(--primary)]">
              09 889 8537
            </a>
          </div>
          <div className="rounded-[var(--radius)] bg-[var(--navy)] p-5 text-white">
            <p className="text-sm font-bold">Need quick answers?</p>
            <p className="mt-1 text-sm text-white/80">Check our FAQ for payments, delivery and layby questions.</p>
            <Link
              href="/help"
              className="mt-4 inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-4 text-xs font-bold uppercase tracking-wide hover:bg-[var(--primary-hover)]"
            >
              View FAQ
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
