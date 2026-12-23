import { NextResponse } from "next/server";
import { syncPaymentIntentById } from "@/lib/billing";
import { CheckoutSyncBody, publicCheckoutSyncResult } from "@/lib/checkout-sync-input";
import { prisma } from "@/lib/db";
import { clientIp, rateLimitResponse, SYNC_IP_LIMIT, SYNC_WINDOW_MS, takeRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Local / success-page helper when the Airwallex webhook is not yet reachable. */
export async function POST(req: Request) {
  const limited = takeRateLimit(`sync:${clientIp(req)}`, SYNC_IP_LIMIT, SYNC_WINDOW_MS);
  if (!limited.ok) {
    return rateLimitResponse(limited.retryAfterSec);
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = CheckoutSyncBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid order number or PaymentIntent id" }, { status: 400 });
  }

  let intentId = parsed.data.intentId;
  const orderNumber = parsed.data.orderNumber;

  if (intentId && orderNumber) {
    const payment = await prisma.payment.findFirst({
      where: {
        airwallexPaymentIntentId: intentId,
        contract: { orderNumber },
      },
    });
    if (!payment) {
      return NextResponse.json({ error: "PaymentIntent does not match that order" }, { status: 404 });
    }
  }

  if (!intentId && orderNumber) {
    const payment =
      (await prisma.payment.findFirst({
        where: {
          contract: { orderNumber },
          status: "pending",
          airwallexPaymentIntentId: { not: null },
        },
        orderBy: { createdAt: "desc" },
      })) ||
      (await prisma.payment.findFirst({
        where: {
          contract: { orderNumber },
          airwallexPaymentIntentId: { not: null },
        },
        orderBy: { createdAt: "desc" },
      }));
    intentId = payment?.airwallexPaymentIntentId || undefined;
  }

  if (!intentId) {
    return NextResponse.json({ error: "No pending PaymentIntent found" }, { status: 404 });
  }

  if (!orderNumber) {
    const known = await prisma.payment.findFirst({
      where: { airwallexPaymentIntentId: intentId },
      select: { id: true },
    });
    if (!known) {
      return NextResponse.json({ error: "Unknown PaymentIntent" }, { status: 404 });
    }
  }

  try {
    const result = await syncPaymentIntentById(intentId);
    return NextResponse.json(publicCheckoutSyncResult(result));
  } catch (err) {
    console.error("[checkout sync]", err);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
