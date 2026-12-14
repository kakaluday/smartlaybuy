import type { Metadata } from "next";
import { buildContractHtml } from "@/lib/contract-template";
import Link from "next/link";
import { scopeEmbeddedLegalHtml } from "@/lib/legal-html";

export const metadata: Metadata = {
  title: "Smartlaybuy Agreement & Terms",
  description: "Preview of the Smartlaybuy sale agreement and Terms and Conditions of Sale.",
};

export default function LegalAgreementPage() {
  const sample = buildContractHtml({
    agreementNumber: "SAMPLE",
    signedAt: new Date(),
    customerName: "[Your name]",
    customerEmail: "[Your email]",
    dateOfBirth: "[DOB]",
    address: "[Address]",
    deliveryAddress: "[Delivery address]",
    homePhone: "",
    mobilePhone: "[Mobile]",
    idType: "[ID type]",
    idNumber: "[ID number]",
  });

  return (
    <div className="page-wrap">
      <p className="page-kicker">Legal</p>
      <h1>
        Smartlaybuy Agreement &amp; Terms
      </h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        Preview of the agreement emailed at signup, including the full Terms and Conditions of Sale (sections 1–16).
        Have a NZ lawyer review before production use.
      </p>
      <p className="mt-2 text-sm">
        <Link href="/legal/terms" className="font-bold text-[var(--accent)] hover:underline">
          View Terms and Conditions of Sale only →
        </Link>
      </p>
      <div
        className="legal-doc mt-8 overflow-x-auto rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-6"
        dangerouslySetInnerHTML={{ __html: scopeEmbeddedLegalHtml(sample) }}
      />
    </div>
  );
}
