import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { applySucceededPaymentIntent } from "@/lib/billing";
import { isBuyNowContract } from "@/lib/buy-now";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const TIMESTAMP_TOLERANCE_MS = 5 * 60 * 1000;

function verifyAirwallexSignature(opts: {
  rawBody: string;
  timestamp: string | null;
  signature: string | null;
  secret: string;
}) {
  if (!opts.timestamp || !opts.signature) return false;

  const ts = Number(opts.timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > TIMESTAMP_TOLERANCE_MS) {
    return false;
  }

  const expected = createHmac("sha256", opts.secret)
    .update(`${opts.timestamp}${opts.rawBody}`)
    .digest("hex");

  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(opts.signature, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

type WebhookEnvelope = {
  id?: string;
  name?: string;
  data?: {
    object?: Record<string, unknown>;
  };
};

export async function POST(req: Request) {
  const secret = process.env.AIRWALLEX_WEBHOOK_SECRET?.trim();
  const rawBody = await req.text();

  if (!secret) {
    console.error("[airwallex webhook] AIRWALLEX_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook is not configured" }, { status: 500 });
  }

  const ok = verifyAirwallexSignature({
    rawBody,
    timestamp: req.headers.get("x-timestamp"),
    signature: req.headers.get("x-signature"),
    secret,
  });
  if (!ok) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: WebhookEnvelope;
  try {
    event = JSON.parse(rawBody) as WebhookEnvelope;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = event.name || "";
  const object = event.data?.object;

  try {
    if (name === "payment_intent.succeeded" && object) {
      try {
        await applySucceededPaymentIntent(object);
      } catch (err) {
        console.error("[airwallex webhook] payment_intent.succeeded handler", err);
        return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
      }
    }

    if (
      (name === "payment_consent.verified" || name === "payment_consent.created") &&
      object &&
      typeof object.id === "string"
    ) {
      const consentId = object.id;
      const customerId = typeof object.customer_id === "string" ? object.customer_id : null;
      const pm = object.payment_method as { id?: string } | string | undefined;
      const methodId = typeof pm === "string" ? pm : pm?.id || null;

      if (customerId) {
        const matches = await prisma.laybuyContract.findMany({
          where: {
            airwallexCustomerId: customerId,
            OR: [{ airwallexPaymentConsentId: null }, { airwallexPaymentConsentId: consentId }],
          },
          select: { id: true, weeklyCents: true, totalCents: true },
        });
        const laybuyIds = matches.filter((row) => !isBuyNowContract(row)).map((row) => row.id);
        if (laybuyIds.length > 0) {
          await prisma.laybuyContract.updateMany({
            where: { id: { in: laybuyIds } },
            data: {
              airwallexPaymentConsentId: consentId,
              ...(methodId ? { airwallexPaymentMethodId: methodId } : {}),
            },
          });
        }
      }
    }
  } catch (err) {
    console.error("[airwallex webhook]", name, err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
