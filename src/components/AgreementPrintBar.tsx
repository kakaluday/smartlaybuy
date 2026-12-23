"use client";

export function AgreementPrintBar({ pdfHref }: { pdfHref: string }) {
  return (
    <div className="agreement-print-hide flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex h-10 items-center rounded-full border border-[var(--ink)] px-4 text-sm font-semibold"
      >
        Print / Save PDF
      </button>
      <a
        href={pdfHref}
        className="inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-4 text-sm font-semibold text-white"
      >
        Download PDF
      </a>
    </div>
  );
}
