import { NextResponse } from "next/server";
import { z } from "zod";
import {
  airwallexEnv,
  createAirwallexCustomer,
  createPaymentIntent,
  getAirwallexToken,
  weeklyInstallmentConsent,
} from "@/lib/airwallex";
import { appUrl } from "@/lib/app-url";
import { checkoutFigures, MAX_LINE_QTY, MAX_LINES, MAX_SLUG_LENGTH, quoteLines } from "@/lib/cart-pricing";
import { prisma } from "@/lib/db";
import { findProductsByClientSlugs } from "@/lib/products";
import { getSessionUserId } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(120),
  weeklyCents: z.union([z.literal(2000), z.literal(5000), z.literal(8000), z.literal(10000)]),
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(MAX_SLUG_LENGTH),
        qty: z.number().int().positive().max(MAX_LINE_QTY),
      }),
    )
    .min(1)
    .max(MAX_LINES),
});

function validationError(error: z.ZodError) {
  const issue = error.issues[0];
  const path = issue?.path ?? [];
  if (path.includes("qty")) return `Quantity must be a whole number from 1 to ${MAX_LINE_QTY}.`;
  if (path.includes("slug")) return "Each cart item needs a product slug.";
  if (path.includes("email")) return "Enter a valid email address.";
  if (path.includes("name")) return "Enter your name.";
  if (path.includes("weeklyCents")) return "Choose a weekly amount of $20, $50, $80, or $100.";
  if (path.includes("items") && issue?.code === "too_big") {
    return `You can check out at most ${MAX_LINES} products at once.`;
  }
  if (path.includes("items")) return "Your cart is empty.";
  return issue?.message || "Check your details and try again.";
}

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
    return NextResponse.json({ error: validationError(parsed.error) }, { status: 400 });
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
