import { NextResponse } from "next/server";
import { z } from "zod";
import { syncPaymentIntentById } from "@/lib/billing";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const Body = z.object({
  orderNumber: z.string().min(3).optional(),
  intentId: z.string().min(3).optional(),
});

/** Local / success-page helper when the Airwallex webhook is not yet reachable. */
export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  let intentId = parsed.data.intentId;

  if (!intentId && parsed.data.orderNumber) {
    const payment = await prisma.payment.findFirst({
      where: {
        contract: { orderNumber: parsed.data.orderNumber },
        status: "pending",
        airwallexPaymentIntentId: { not: null },
      },
      orderBy: { createdAt: "desc" },
    });
    intentId = payment?.airwallexPaymentIntentId || undefined;
  }

  if (!intentId) {
    return NextResponse.json({ error: "No pending PaymentIntent found" }, { status: 404 });
  }

  try {
    const result = await syncPaymentIntentById(intentId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 },
    );
  }
}
