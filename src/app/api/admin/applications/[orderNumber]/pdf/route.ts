import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/agreement-access";
import { generateAgreementPdf } from "@/lib/agreement-pdf";
import { prisma } from "@/lib/db";
import { parseApplicationSnapshot } from "@/lib/laybuy-application";
import { agreementPdfFilename } from "@/lib/order-emails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const admin = await requireAdminUser();
  if (!admin.ok) {
    return NextResponse.json({ error: "Not found" }, { status: admin.reason === "unauthenticated" ? 401 : 404 });
  }

  const { orderNumber } = await params;
  const application = await prisma.laybuyApplication.findFirst({
    where: { contract: { orderNumber } },
  });
  if (!application) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdf = await generateAgreementPdf(parseApplicationSnapshot(application.snapshotJson), application.contentHash);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${agreementPdfFilename(orderNumber)}"`,
      "Cache-Control": "no-store",
    },
  });
}
