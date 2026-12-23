import { NextResponse } from "next/server";
import { resolveCustomerAgreementHtml } from "@/lib/customer-agreement-html";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";

type Params = Promise<{ number: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { number } = await params;
  const agreement = await prisma.customerAgreement.findUnique({
    where: { agreementNumber: number },
  });
  if (!agreement || agreement.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filename = agreement.agreementNumber.replace(/[^A-Za-z0-9._-]/g, "");
  const resolved = resolveCustomerAgreementHtml(agreement);
  return new NextResponse(resolved.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="${filename || "agreement"}.html"`,
      "Cache-Control": "no-store",
    },
  });
}
