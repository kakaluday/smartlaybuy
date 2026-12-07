import { NextResponse } from "next/server";
import { z } from "zod";
import {
  airwallexEnv,
  createAirwallexCustomer,
  createPaymentIntent,
  getAirwallexToken,
  weeklyInstallmentConsent,
} from "@/lib/airwallex";
import { prisma } from "@/lib/db";
import { findProductBySlug } from "@/lib/products";
import { weeksFor } from "@/lib/money";
import { getSessionUserId } from "@/lib/session";

export const runtime = "nodejs";

const Body = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(120),
  weeklyCents: z.union([z.literal(2000), z.literal(5000), z.literal(8000), z.literal(10000)]),
  items: z
    .array(
      z.object({
        slug: z.string(),
        name: z.string(),
        priceCents: z.number().int().positive(),
        qty: z.number().int().positive(),
      }),
    )
    .min(1),
});

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  const firstName = parts[0] || "Customer";
  const lastName = parts.slice(1).join(" ") || ".";
  return { firstName, lastName };
}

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

  const { email, name, weeklyCents, items } = parsed.data;
  const totalCents = items.reduce((n, i) => n + i.priceCents * i.qty, 0);
  if (weeklyCents >= totalCents) {
    return NextResponse.json({ error: "Weekly amount must be less than total" }, { status: 400 });
  }

  const weeks = weeksFor(totalCents, weeklyCents);
  const weeklyDollars = weeklyCents / 100;
  const orderNumber = `SLB-${Date.now().toString(36).toUpperCase()}`;
  const productName = items.map((i) => (i.qty > 1 ? `${i.name} ×${i.qty}` : i.name)).join("; ");
  const { firstName, lastName } = splitName(name);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";
  const { token, baseUrl, env } = await getAirwallexToken();

  const customer = await createAirwallexCustomer({
    token,
    baseUrl,
    email,
    firstName,
    lastName,
    merchantCustomerId: `slb_${email.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 40)}_${Date.now()}`,
  });

  const intent = await createPaymentIntent({
    token,
    baseUrl,
    amount: weeklyDollars,
    currency: "NZD",
    customerId: customer.id,
    merchantOrderId: orderNumber,
    descriptor: "Smart Laybuy",
    metadata: {
      order_number: orderNumber,
      weekly_cents: String(weeklyCents),
      total_cents: String(totalCents),
      weeks: String(weeks),
      customer_email: email,
    },
  });

  const resolvedProduct = await findProductBySlug(items[0].slug);
  const firstProduct = resolvedProduct?.product;
  const userId = await getSessionUserId();

  const contract = await prisma.laybuyContract.create({
    data: {
      orderNumber,
      userId: userId || undefined,
      productId: firstProduct?.id,
      productName,
      totalCents,
      weeklyCents,
      paidCents: 0,
      status: "pending_payment",
      customerName: name,
      customerEmail: email,
      airwallexCustomerId: customer.id,
      payments: {
        create: {
          userId: userId || undefined,
          amountCents: weeklyCents,
          currency: "NZD",
          status: "pending",
          airwallexPaymentIntentId: intent.id,
        },
      },
    },
  });

  const paymentConsent = weeklyInstallmentConsent({ weeklyDollars, weeks });

  return NextResponse.json({
    orderNumber,
    contractId: contract.id,
    intentId: intent.id,
    clientSecret: intent.clientSecret,
    customerId: customer.id,
    currency: "NZD",
    countryCode: "NZ",
    env: airwallexEnv() === "prod" ? "prod" : "demo",
    amount: weeklyDollars,
    weeks,
    paymentConsent,
    successUrl: `${appUrl}/cart/success?order=${encodeURIComponent(orderNumber)}`,
    apiHost: baseUrl,
  });
}
