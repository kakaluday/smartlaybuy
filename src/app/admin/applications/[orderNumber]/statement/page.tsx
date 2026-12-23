import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AgreementPrintBar } from "@/components/AgreementPrintBar";
import { requireAdminUser } from "@/lib/agreement-access";
import { prisma } from "@/lib/db";
import { scopeEmbeddedLegalHtml } from "@/lib/legal-html";
import { buildS36dStatementHtml } from "@/lib/s36d-statement";

export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;

export const metadata: Metadata = {
  title: "Layby account statement",
};

export default async function AdminStatementPage({ params }: { params: Params }) {
  const admin = await requireAdminUser();
  if (!admin.ok && admin.reason === "unauthenticated") redirect("/login?next=/admin/applications");
  if (!admin.ok) notFound();

  const { orderNumber } = await params;
  const contract = await prisma.laybuyContract.findUnique({
    where: { orderNumber },
    include: { application: { select: { applicationNumber: true, fullName: true, email: true } } },
  });
  if (!contract) notFound();

  const html = buildS36dStatementHtml({
    orderNumber: contract.orderNumber,
    applicationNumber: contract.application?.applicationNumber,
    customerName: contract.application?.fullName || contract.customerName || "",
    customerEmail: contract.application?.email || contract.customerEmail || "",
    productName: contract.productName,
    totalCents: contract.totalCents,
    paidCents: contract.paidCents,
    weeklyCents: contract.weeklyCents,
    status: contract.status,
    nextChargeAt: contract.nextChargeAt,
  });

  return (
    <div className="page-wrap">
      <p className="text-sm">
        <Link href="/admin/applications" className="font-bold text-[var(--accent)] hover:underline">
          ← All applications
        </Link>
      </p>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="page-kicker">FTA s 36D</p>
          <h1>Account statement {contract.orderNumber}</h1>
        </div>
        <AgreementPrintBar pdfHref={`/api/admin/applications/${encodeURIComponent(orderNumber)}/statement/pdf`} />
      </div>
      <div
        className="legal-doc overflow-x-auto rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-6"
        dangerouslySetInnerHTML={{ __html: scopeEmbeddedLegalHtml(html) }}
      />
    </div>
  );
}
