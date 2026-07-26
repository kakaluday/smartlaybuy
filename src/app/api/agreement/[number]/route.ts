import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params = Promise<{ number: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const { number } = await params;
  const agreement = await prisma.customerAgreement.findUnique({
    where: { agreementNumber: number },
  });
  if (!agreement) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(agreement.contractHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="${agreement.agreementNumber}.html"`,
    },
  });
}
