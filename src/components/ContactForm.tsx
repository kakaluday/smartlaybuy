"use client";

import { FormEvent, useState } from "react";

const SALES_EMAIL = "sales@smartlaybuy.com";
const CONTACT_EMAIL = "contact@smartlaybuy.com";
const ENQUIRY_NEW_ORDER = "New order / onboarding";
const ENQUIRY_POST_SALES = "Post-sales enquiry";

function emailForEnquiry(enquiryType: string) {
  return enquiryType === ENQUIRY_POST_SALES ? CONTACT_EMAIL : SALES_EMAIL;
}

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [sentTo, setSentTo] = useState(SALES_EMAIL);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const enquiryType = String(form.get("enquiryType") || ENQUIRY_NEW_ORDER).trim();
    const subject = String(form.get("subject") || "Website enquiry").trim();
    const message = String(form.get("message") || "").trim();
    const destination = emailForEnquiry(enquiryType);

    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
      `Enquiry type: ${enquiryType}`,
      "",
      message,
    ]
      .filter((line) => line !== null)
      .join("\n");

    const mailto = `mailto:${destination}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setSentTo(destination);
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
        <span className="mb-1.5 block font-semibold text-[var(--ink)]">Enquiry type</span>
        <select
          name="enquiryType"
          defaultValue={ENQUIRY_NEW_ORDER}
          required
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        >
          <option value={ENQUIRY_NEW_ORDER}>{ENQUIRY_NEW_ORDER}</option>
          <option value={ENQUIRY_POST_SALES}>{ENQUIRY_POST_SALES}</option>
        </select>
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
          <a href={`mailto:${sentTo}`} className="font-semibold text-[var(--accent)] hover:underline">
            {sentTo}
          </a>
          . If it doesn&apos;t, email us directly.
        </p>
      ) : null}
    </form>
  );
}
