import { buildContractHtml } from "@/lib/contract-template";
import Link from "next/link";

export const metadata = {
  title: "Smartlaybuy Agreement & Terms",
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        Smartlaybuy Agreement &amp; Terms
      </h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        Preview of the agreement emailed at signup, including the full Terms and Conditions of Sale (sections 1–16).
        Have a NZ lawyer review before production use.
      </p>
      <p className="mt-2 text-sm">
        <Link href="/legal/terms" className="font-bold text-[var(--primary)] hover:underline">
          View Terms and Conditions of Sale only →
        </Link>
      </p>
      <div
        className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-white"
        dangerouslySetInnerHTML={{ __html: sample }}
      />
    </div>
  );
}
