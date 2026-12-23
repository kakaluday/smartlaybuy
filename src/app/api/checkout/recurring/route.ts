import { NextResponse } from "next/server";
import {
  airwallexEnv,
  createAirwallexCustomer,
  createPaymentIntent,
  getAirwallexToken,
  weeklyInstallmentConsent,
} from "@/lib/airwallex";
import { appUrl } from "@/lib/app-url";
import { checkoutFigures, quoteLines } from "@/lib/cart-pricing";
import { RecurringCheckoutBody, recurringCheckoutValidationError } from "@/lib/checkout-recurring-input";
import { prisma } from "@/lib/db";
import { findProductsByClientSlugs } from "@/lib/products";
import { getSessionUserId } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const parsed = RecurringCheckoutBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: recurringCheckoutValidationError(parsed.error) }, { status: 400 });
  }

  const { email, name, weeklyCents, items } = parsed.data;

  let products;
  try {
    const resolved = await findProductsByClientSlugs(items.map((item) => item.slug));
    const byStoredSlug = new Map([...resolved.values()].map((product) => [product.slug, product]));
    products = [...byStoredSlug.values()];
  } catch {
    return NextResponse.json({ error: "Could not load product prices. Try again." }, { status: 503 });
  }

  const quote = quoteLines(items, products);
  if (!quote.ok) {
    return NextResponse.json({ error: quote.error }, { status: quote.status });
  }

  if (weeklyCents >= quote.totalCents) {
    return NextResponse.json({ error: "Weekly amount must be less than total" }, { status: 400 });
  }

  const figures = checkoutFigures(quote.totalCents, weeklyCents);
  const productName = quote.lines.map((line) => (line.qty > 1 ? `${line.name} ×${line.qty}` : line.name)).join("; ");
  const orderNumber = `SLB-${Date.now().toString(36).toUpperCase()}`;
  const { firstName, lastName } = splitName(name);

  const checkoutAppUrl = appUrl();
  const { token, baseUrl } = await getAirwallexToken();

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
    amount: figures.intentAmountDollars,
    currency: "NZD",
    customerId: customer.id,
    merchantOrderId: orderNumber,
    descriptor: "Smart Laybuy",
    metadata: {
      order_number: orderNumber,
      weekly_cents: String(figures.weeklyCents),
      total_cents: String(figures.totalCents),
      weeks: String(figures.weeks),
      customer_email: email,
    },
  });

  const userId = await getSessionUserId();

  const contract = await prisma.laybuyContract.create({
    data: {
      orderNumber,
      userId: userId || undefined,
      productId: quote.lines[0].productId,
      productName,
      totalCents: figures.totalCents,
      weeklyCents: figures.weeklyCents,
      paidCents: 0,
      status: "pending_payment",
      customerName: name,
      customerEmail: email,
      airwallexCustomerId: customer.id,
      payments: {
        create: {
          userId: userId || undefined,
          amountCents: figures.weeklyCents,
          currency: "NZD",
          status: "pending",
          airwallexPaymentIntentId: intent.id,
        },
      },
    },
  });

  const paymentConsent = weeklyInstallmentConsent({
    weeklyDollars: figures.intentAmountDollars,
    weeks: figures.weeks,
  });

  return NextResponse.json({
    orderNumber,
    contractId: contract.id,
    intentId: intent.id,
    clientSecret: intent.clientSecret,
    customerId: customer.id,
    currency: "NZD",
    countryCode: "NZ",
    env: airwallexEnv() === "prod" ? "prod" : "demo",
    amount: figures.intentAmountDollars,
    weeks: figures.weeks,
    paymentConsent,
    successUrl: `${checkoutAppUrl}/cart/success?order=${encodeURIComponent(orderNumber)}`,
    apiHost: baseUrl,
  });
}
