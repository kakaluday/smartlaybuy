import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Smart Laybuy Limited — new orders and onboarding at sales@smartlaybuy.com, post-sales enquiries at contact@smartlaybuy.com, or call 09 889 8537.",
};

export default function ContactPage() {
  return (
    <div className="page-wrap">
      <p className="page-kicker">Smart Laybuy Limited</p>
      <h1>Contact Us</h1>
      <p className="page-lead">
        Send us a message and we&apos;ll get back to you as soon as we can. Choose the enquiry type on the form:
        new orders and onboarding go to{" "}
        <a href="mailto:sales@smartlaybuy.com" className="font-semibold text-[var(--accent)] hover:underline">
          sales@smartlaybuy.com
        </a>
        , and post-sales enquiries go to{" "}
        <a href="mailto:contact@smartlaybuy.com" className="font-semibold text-[var(--accent)] hover:underline">
          contact@smartlaybuy.com
        </a>
        .
      </p>

      <div className="mt-8 grid gap-8 sm:grid-cols-[1.2fr_0.8fr]">
        <div className="glass-panel rounded-[var(--radius)] p-5 sm:p-6">
          <ContactForm />
        </div>

        <aside className="space-y-4">
          <div className="rounded-[var(--radius)] bg-[var(--surface)] p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Email</p>
            <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
              New orders &amp; onboarding
            </p>
            <a
              href="mailto:sales@smartlaybuy.com"
              className="mt-1 block text-lg font-semibold text-[var(--accent)] hover:underline"
            >
              sales@smartlaybuy.com
            </a>
            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Post-sales enquiries</p>
            <a
              href="mailto:contact@smartlaybuy.com"
              className="mt-1 block text-lg font-semibold text-[var(--accent)] hover:underline"
            >
              contact@smartlaybuy.com
            </a>
          </div>
          <div className="rounded-[var(--radius)] bg-[var(--surface)] p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Phone</p>
            <a href="tel:098898537" className="mt-1 block text-lg font-semibold text-[var(--ink)] hover:text-[var(--accent)]">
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
