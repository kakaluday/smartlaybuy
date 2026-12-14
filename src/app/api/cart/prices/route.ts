import { NextResponse } from "next/server";
import { parseSlugList } from "@/lib/cart-pricing";
import { listedPreviewPrices } from "@/lib/catalog";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Current catalogue unit prices for the cart page. Inactive products are omitted. */
export async function GET(req: Request) {
  const parsed = parseSlugList(new URL(req.url).searchParams.get("slugs"));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const preview = listedPreviewPrices(parsed.slugs);
  if (preview) {
    return NextResponse.json({ items: preview }, { headers: { "Cache-Control": "no-store" } });
  }

  let products;
  try {
    products = await prisma.product.findMany({
      where: { slug: { in: parsed.slugs }, active: true },
      select: { slug: true, priceCents: true },
    });
  } catch {
    return NextResponse.json({ error: "Could not load product prices. Try again." }, { status: 503 });
  }

  const items = products
    .filter((product) => Number.isInteger(product.priceCents) && product.priceCents > 0)
    .map((product) => ({ slug: product.slug, priceCents: product.priceCents }));

  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
