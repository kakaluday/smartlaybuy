import { NextResponse } from "next/server";
import { authorizeSignupAgreement } from "@/lib/agreement-access";
import { generateSignupAgreementPdf, isPdfBuffer } from "@/lib/agreement-pdf";
import { partyFromSignupAgreement, signupAgreementPdfFilename } from "@/lib/signup-agreement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = Promise<{ number: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const { number } = await params;
  const access = await authorizeSignupAgreement(number);
  if (!access.ok || !access.agreement) {
    const error =
      access.status === 401 ? "Not signed in." : access.status === 403 ? "Forbidden" : "Not found";
    return NextResponse.json({ error }, { status: access.ok ? 404 : access.status });
  }

  const pdf = await generateSignupAgreementPdf(partyFromSignupAgreement(access.agreement));
  if (!isPdfBuffer(pdf)) {
    return NextResponse.json({ error: "Could not generate agreement PDF." }, { status: 500 });
  }

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${signupAgreementPdfFilename(access.agreement.agreementNumber)}"`,
      "Cache-Control": "no-store",
    },
  });
}
