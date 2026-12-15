import { NextResponse } from "next/server";
import { listedPricesForClientSlugs, parseSlugList } from "@/lib/cart-pricing";
import { listedPreviewPrices } from "@/lib/catalog";
import { findProductsByClientSlugs } from "@/lib/products";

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
    const resolved = await findProductsByClientSlugs(parsed.slugs);
    products = [...new Map([...resolved.values()].map((product) => [product.slug, product])).values()];
  } catch {
    return NextResponse.json({ error: "Could not load product prices. Try again." }, { status: 503 });
  }

  const items = listedPricesForClientSlugs(parsed.slugs, products);

  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
