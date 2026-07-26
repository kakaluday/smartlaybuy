"use client";

import { FormEvent, useState } from "react";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const subject = String(form.get("subject") || "Website enquiry").trim();
    const message = String(form.get("message") || "").trim();

    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
      "",
      message,
    ]
      .filter((line) => line !== null)
      .join("\n");

    const mailto = `mailto:info@smartlaybuy.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setSent(true);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm">
        <span className="mb-1.5 block font-semibold text-[var(--ink)]">Full name</span>
        <input
          name="name"
          required
          autoComplete="name"
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block font-semibold text-[var(--ink)]">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block font-semibold text-[var(--ink)]">Phone (optional)</span>
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block font-semibold text-[var(--ink)]">Subject</span>
        <input
          name="subject"
          defaultValue="Website enquiry"
          required
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block font-semibold text-[var(--ink)]">Message</span>
        <textarea
          name="message"
          required
          rows={5}
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>

      <button
        type="submit"
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)] sm:w-auto"
      >
        Submit
      </button>

      {sent ? (
        <p className="text-sm text-[var(--muted)]">
          Your email app should open addressed to{" "}
          <a href="mailto:info@smartlaybuy.com" className="font-semibold text-[var(--primary)] hover:underline">
            info@smartlaybuy.com
          </a>
          . If it doesn&apos;t, email us directly.
        </p>
      ) : null}
    </form>
  );
}
