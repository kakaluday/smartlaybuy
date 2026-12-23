import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderAgreementView } from "@/components/OrderAgreementView";
import { requireAdminUser } from "@/lib/agreement-access";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { orderNumber } = await params;
  return { title: `Admin application ${orderNumber}` };
}

export default async function AdminApplicationDetailPage({ params }: { params: Params }) {
  const admin = await requireAdminUser();
  if (!admin.ok && admin.reason === "unauthenticated") redirect("/login?next=/admin/applications");
  if (!admin.ok) notFound();

  const { orderNumber } = await params;
  const application = await prisma.laybuyApplication.findFirst({
    where: { contract: { orderNumber } },
    include: { contract: { select: { orderNumber: true } } },
  });
  if (!application) notFound();

  return (
    <div>
      <div className="page-wrap pb-0">
        <p className="text-sm">
          <Link href="/admin/applications" className="font-bold text-[var(--accent)] hover:underline">
            ← All applications
          </Link>
          {" · "}
          <Link
            href={`/admin/applications/${orderNumber}/statement`}
            className="font-bold text-[var(--accent)] hover:underline"
          >
            s 36D statement
          </Link>
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Full ID on this admin record: {application.idType} {application.idNumber}
        </p>
      </div>
      <OrderAgreementView
        orderNumber={application.contract.orderNumber}
        applicationNumber={application.applicationNumber}
        agreementHtml={application.agreementHtml}
        contentHash={application.contentHash}
        pdfHref={`/api/admin/applications/${encodeURIComponent(orderNumber)}/pdf`}
      />
    </div>
  );
}
