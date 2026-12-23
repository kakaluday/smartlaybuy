import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/agreement-access";
import { prisma } from "@/lib/db";
import { generateS36dStatementPdf } from "@/lib/s36d-statement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const admin = await requireAdminUser();
  if (!admin.ok) {
    return NextResponse.json({ error: "Not found" }, { status: admin.reason === "unauthenticated" ? 401 : 404 });
  }

  const { orderNumber } = await params;
  const contract = await prisma.laybuyContract.findUnique({
    where: { orderNumber },
    include: { application: { select: { applicationNumber: true, fullName: true, email: true } } },
  });
  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdf = await generateS36dStatementPdf({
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

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="SmartLaybuy-Statement-${orderNumber}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
