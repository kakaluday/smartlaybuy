import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { scopeEmbeddedLegalHtml } from "@/lib/legal-html";

export const dynamic = "force-dynamic";

type Params = Promise<{ number: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { number } = await params;
  return {
    title: `Agreement ${number}`,
    description: `Your Smart Laybuy agreement ${number}.`,
  };
}

export default async function AgreementPage({ params }: { params: Params }) {
  const { number } = await params;
  const agreement = await prisma.customerAgreement.findUnique({
    where: { agreementNumber: number },
  });
  if (!agreement) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--muted)]">Your Smartlaybuy agreement</p>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{agreement.agreementNumber}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Email status: <strong>{agreement.emailStatus}</strong>
            {agreement.emailedAt ? ` · sent ${agreement.emailedAt.toLocaleString("en-NZ")}` : null}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/shop"
            className="inline-flex h-10 items-center rounded-full border border-[var(--ink)] px-4 text-sm font-semibold"
          >
            Start shopping
          </Link>
          <a
            href={`/api/agreement/${agreement.agreementNumber}`}
            className="inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-4 text-sm font-semibold text-white"
          >
            Download / print
          </a>
        </div>
      </div>
      <div
        className="legal-doc overflow-x-auto rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm sm:p-6"
        dangerouslySetInnerHTML={{ __html: scopeEmbeddedLegalHtml(agreement.contractHtml) }}
      />
    </div>
  );
}
