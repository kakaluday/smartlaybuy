import { AgreementPrintBar } from "@/components/AgreementPrintBar";
import { scopeEmbeddedLegalHtml } from "@/lib/legal-html";

export function OrderAgreementView(opts: {
  orderNumber: string;
  applicationNumber: string;
  agreementHtml: string;
  contentHash: string;
  pdfHref: string;
}) {
  return (
    <div className="page-wrap">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--muted)]">Immutable laybuy agreement</p>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{opts.applicationNumber}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Order {opts.orderNumber} · SHA-256 {opts.contentHash.slice(0, 12)}…
          </p>
        </div>
        <AgreementPrintBar pdfHref={opts.pdfHref} />
      </div>
      <div
        className="legal-doc overflow-x-auto rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm sm:p-6"
        dangerouslySetInnerHTML={{ __html: scopeEmbeddedLegalHtml(opts.agreementHtml) }}
      />
    </div>
  );
}
