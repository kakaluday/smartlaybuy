import { weeksFor } from "@/lib/money";
import { stripCustomerFacingChriscoWording } from "@/lib/sanitize-chrisco-wording";
import { matchProductByClientSlug } from "@/lib/slug";

/** Per-line quantity cap. The cart UI adds one at a time; this stops a tampered payload. */
export const MAX_LINE_QTY = 10;

/** How many distinct products one checkout may include. */
export const MAX_LINES = 20;

export const MAX_SLUG_LENGTH = 200;

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  active: boolean;
  /** Present when a public slug may differ from Product.slug (doubled brand prefix). */
  brand?: string;
};

export type QuoteRequestLine = {
  slug: string;
  qty: number;
};

export type QuoteLine = {
  slug: string;
  name: string;
  priceCents: number;
  qty: number;
  productId: string;
  lineCents: number;
};

export type QuoteFailure = {
  ok: false;
  status: number;
  error: string;
};

export type QuoteSuccess = {
  ok: true;
  lines: QuoteLine[];
  totalCents: number;
};

/**
 * Merchandise total from trusted unit prices.
 * Shipping is not added. The checkout route has never included a shipping fee
 * in the amount charged or stored on the contract.
 */
export function orderTotalCents(lines: { lineCents: number }[]) {
  return lines.reduce((sum, line) => sum + line.lineCents, 0);
}

/**
 * Price every line from catalogue rows. Client-supplied prices are not an input.
 * `active` is the availability flag. The product table has no stock column.
 */
export function quoteLines(requested: QuoteRequestLine[], products: CatalogProduct[]): QuoteSuccess | QuoteFailure {
  const seenSlugs = new Set<string>();
  const seenProducts = new Set<string>();
  const lines: QuoteLine[] = [];

  for (const item of requested) {
    if (seenSlugs.has(item.slug)) {
      return { ok: false, status: 400, error: `Duplicate product in cart: ${item.slug}` };
    }
    seenSlugs.add(item.slug);

    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > MAX_LINE_QTY) {
      return {
        ok: false,
        status: 400,
        error: `Quantity must be a whole number from 1 to ${MAX_LINE_QTY}.`,
      };
    }

    const product = matchProductByClientSlug(item.slug, products);
    if (!product) {
      return { ok: false, status: 404, error: `Product not found: ${item.slug}` };
    }
    if (seenProducts.has(product.id)) {
      return { ok: false, status: 400, error: `Duplicate product in cart: ${item.slug}` };
    }
    seenProducts.add(product.id);
    if (!product.active) {
      return { ok: false, status: 409, error: `Product is unavailable: ${product.name}` };
    }
    if (!Number.isInteger(product.priceCents) || product.priceCents <= 0) {
      return { ok: false, status: 400, error: `Product price is unavailable: ${product.name}` };
    }

    const lineCents = product.priceCents * item.qty;
    if (!Number.isSafeInteger(lineCents)) {
      return { ok: false, status: 400, error: "Order total is too large." };
    }

    lines.push({
      slug: item.slug,
      name: stripCustomerFacingChriscoWording(product.name) || product.name,
      priceCents: product.priceCents,
      qty: item.qty,
      productId: product.id,
      lineCents,
    });
  }

  const totalCents = orderTotalCents(lines);
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
    return { ok: false, status: 400, error: "Order total is too large." };
  }

  return { ok: true, lines, totalCents };
}

/** Figures written to Airwallex and the laybuy contract. The intent charges one week, not the order total. */
export function checkoutFigures(totalCents: number, weeklyCents: number) {
  return {
    totalCents,
    weeklyCents,
    weeks: weeksFor(totalCents, weeklyCents),
    intentAmountDollars: weeklyCents / 100,
  };
}

/** One-off Buy Now figures. The intent charges the full merchandise total. Shipping is not added. */
export function buyNowFigures(totalCents: number) {
  return {
    totalCents,
    weeklyCents: totalCents,
    weeks: 1,
    intentAmountDollars: totalCents / 100,
  };
}

export function pricesDiffer(
  cart: { slug: string; priceCents: number }[],
  listed: { slug: string; priceCents: number }[],
) {
  const bySlug = new Map(listed.map((row) => [row.slug, row.priceCents]));
  return cart.some((item) => {
    const next = bySlug.get(item.slug);
    return typeof next === "number" && next !== item.priceCents;
  });
}

/** Prices for the cart page, keyed by the slug the client sent. Inactive rows are omitted. */
export function listedPricesForClientSlugs(requested: string[], products: CatalogProduct[]) {
  const items: { slug: string; priceCents: number }[] = [];
  for (const slug of requested) {
    const product = matchProductByClientSlug(slug, products);
    if (!product?.active) continue;
    if (!Number.isInteger(product.priceCents) || product.priceCents <= 0) continue;
    items.push({ slug, priceCents: product.priceCents });
  }
  return items;
}

export function parseSlugList(raw: string | null): { ok: true; slugs: string[] } | { ok: false; error: string } {
  if (!raw?.trim()) return { ok: false, error: "Provide at least one product slug." };

  const slugs: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const slug = part.trim();
    if (!slug) continue;
    if (slug.length > MAX_SLUG_LENGTH) return { ok: false, error: "A product slug is too long." };
    if (seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
  }

  if (slugs.length === 0) return { ok: false, error: "Provide at least one product slug." };
  if (slugs.length > MAX_LINES) return { ok: false, error: `Send at most ${MAX_LINES} products.` };
  return { ok: true, slugs };
}
