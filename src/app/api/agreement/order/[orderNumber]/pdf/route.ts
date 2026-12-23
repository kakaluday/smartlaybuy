import { NextResponse } from "next/server";
import { authorizeOrderAgreement } from "@/lib/agreement-access";
import { generateAgreementPdf } from "@/lib/agreement-pdf";
import { agreementPdfFilename } from "@/lib/order-emails";
import { parseApplicationSnapshot } from "@/lib/laybuy-application";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;

export async function GET(req: Request, { params }: { params: Params }) {
  const { orderNumber } = await params;
  const token = new URL(req.url).searchParams.get("token");
  const access = await authorizeOrderAgreement({ orderNumber, token });
  if (!access.ok || !access.application) {
    return NextResponse.json({ error: access.status === 401 ? "Not signed in." : "Not found" }, { status: access.ok ? 404 : access.status });
  }

  const snapshot = parseApplicationSnapshot(access.application.snapshotJson);
  const pdf = await generateAgreementPdf(snapshot, access.application.contentHash);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${agreementPdfFilename(orderNumber)}"`,
      "Cache-Control": "no-store",
    },
  });
}
