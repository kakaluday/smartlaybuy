import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/agreement-access";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin.ok) {
    return NextResponse.json({ error: "Not found" }, { status: admin.reason === "unauthenticated" ? 401 : 404 });
  }

  const rows = await prisma.laybuyApplication.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      contract: {
        select: { orderNumber: true, status: true, totalCents: true, weeklyCents: true, paidCents: true },
      },
    },
  });

  const header = [
    "applicationNumber",
    "orderNumber",
    "fullName",
    "email",
    "totalCents",
    "weeklyCents",
    "paidCents",
    "status",
    "termsVersion",
    "termsAcceptedAt",
    "customerEmailStatus",
    "merchantEmailStatus",
    "contentHash",
  ];
  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [
        csvCell(row.applicationNumber),
        csvCell(row.contract.orderNumber),
        csvCell(row.fullName),
        csvCell(row.email),
        csvCell(row.contract.totalCents),
        csvCell(row.contract.weeklyCents),
        csvCell(row.contract.paidCents),
        csvCell(row.contract.status),
        csvCell(row.termsVersion),
        csvCell(row.termsAcceptedAt.toISOString()),
        csvCell(row.customerEmailStatus),
        csvCell(row.merchantEmailStatus),
        csvCell(row.contentHash),
      ].join(","),
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="laybuy-applications.csv"',
      "Cache-Control": "no-store",
    },
  });
}
