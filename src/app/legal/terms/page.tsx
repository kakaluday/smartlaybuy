import type { Metadata } from "next";
import { buildTermsHtml } from "@/lib/contract-template";
import { TERMS_EFFECTIVE_DATE, TERMS_VERSION } from "@/lib/terms";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms and Conditions of Sale",
  description: "Terms and Conditions of Sale for Smart Laybuy Limited layby agreements.",
};

export default function TermsPage() {
  return (
    <div className="page-wrap">
      <p className="page-kicker">Legal</p>
      <h1>Terms and Conditions of Sale</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        These Terms apply to every Smartlaybuy agreement. Version {TERMS_VERSION}, effective {TERMS_EFFECTIVE_DATE}.
        Also included with your emailed customer agreement at signup and with each laybuy order agreement.
      </p>
      <p className="mt-2 text-sm">
        <Link href="/legal/privacy" className="font-bold text-[var(--accent)] hover:underline">
          Privacy Policy
        </Link>
      </p>
      <p className="mt-2 text-sm">
        <Link href="/legal/smartlaybuy-agreement" className="font-bold text-[var(--accent)] hover:underline">
          ← Full agreement preview
        </Link>
      </p>
      <div
        className="legal-doc mt-8 overflow-x-auto rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-6"
        dangerouslySetInnerHTML={{ __html: buildTermsHtml() }}
      />
    </div>
  );
}
