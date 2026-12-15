/**
 * Server pricing rules, with no database.
 * Run: npx tsx scripts/check-cart-pricing.ts
 */
import assert from "node:assert/strict";
import {
  MAX_LINE_QTY,
  checkoutFigures,
  listedPricesForClientSlugs,
  orderTotalCents,
  parseSlugList,
  pricesDiffer,
  quoteLines,
  type CatalogProduct,
} from "../src/lib/cart-pricing";
import { doubledStoredSlugCandidates, matchProductByClientSlug } from "../src/lib/slug";

const catalog: CatalogProduct[] = [
  { id: "p1", slug: "watch", name: "Wave Watch", priceCents: 22360, active: true },
  { id: "p2", slug: "case", name: "Watch Case", priceCents: 1500, active: true },
  { id: "p3", slug: "gone", name: "Retired Speaker", priceCents: 9999, active: false },
  { id: "p4", slug: "broken", name: "Bad Price", priceCents: 0, active: true },
];

const tamperedClientPriceCents = 100;
const quoted = quoteLines(
  [
    { slug: "watch", qty: 1, priceCents: tamperedClientPriceCents } as { slug: string; qty: number },
    { slug: "case", qty: 2 },
  ],
  catalog,
);

assert.equal(quoted.ok, true);
if (!quoted.ok) throw new Error("expected a quote");

assert.equal(quoted.lines[0].priceCents, 22360);
assert.equal(quoted.lines[0].lineCents, 22360);
assert.equal(quoted.lines[1].lineCents, 3000);
assert.equal(quoted.totalCents, 25360);
assert.equal(quoted.totalCents, orderTotalCents(quoted.lines));
assert.notEqual(quoted.totalCents, tamperedClientPriceCents);
assert.notEqual(quoted.totalCents, 25360 + 1500);

const figures = checkoutFigures(quoted.totalCents, 2000);
assert.equal(figures.intentAmountDollars, 20);
assert.equal(figures.weeklyCents, 2000);
assert.equal(figures.totalCents, 25360);
assert.equal(figures.weeks, Math.ceil(25360 / 2000));
assert.equal(figures.weeks, 13);

const missing = quoteLines([{ slug: "no-such-product", qty: 1 }], catalog);
assert.equal(missing.ok, false);
if (!missing.ok) assert.equal(missing.status, 404);

const inactive = quoteLines([{ slug: "gone", qty: 1 }], catalog);
assert.equal(inactive.ok, false);
if (!inactive.ok) {
  assert.equal(inactive.status, 409);
  assert.match(inactive.error, /unavailable/i);
}

const badPrice = quoteLines([{ slug: "broken", qty: 1 }], catalog);
assert.equal(badPrice.ok, false);
if (!badPrice.ok) assert.equal(badPrice.status, 400);

for (const qty of [0, -1, 1.5, MAX_LINE_QTY + 1]) {
  const badQty = quoteLines([{ slug: "watch", qty }], catalog);
  assert.equal(badQty.ok, false, `qty ${qty} should be rejected`);
  if (!badQty.ok) assert.equal(badQty.status, 400);
}

const atMax = quoteLines([{ slug: "watch", qty: MAX_LINE_QTY }], catalog);
assert.equal(atMax.ok, true);
if (atMax.ok) assert.equal(atMax.lines[0].lineCents, 22360 * MAX_LINE_QTY);

const duplicate = quoteLines(
  [
    { slug: "watch", qty: 1 },
    { slug: "watch", qty: 1 },
  ],
  catalog,
);
assert.equal(duplicate.ok, false);
if (!duplicate.ok) assert.equal(duplicate.status, 400);

assert.equal(pricesDiffer([{ slug: "watch", priceCents: 100 }], [{ slug: "watch", priceCents: 22360 }]), true);
assert.equal(pricesDiffer([{ slug: "watch", priceCents: 22360 }], [{ slug: "watch", priceCents: 22360 }]), false);
assert.equal(pricesDiffer([{ slug: "watch", priceCents: 100 }], []), false);

assert.equal(parseSlugList(null).ok, false);
assert.equal(parseSlugList("  ")?.ok, false);
assert.equal(parseSlugList("watch, case,watch").ok, true);
if (parseSlugList("watch, case,watch").ok) {
  const parsed = parseSlugList("watch, case,watch");
  if (parsed.ok) assert.deepEqual(parsed.slugs, ["watch", "case"]);
}
assert.equal(parseSlugList("a".repeat(201)).ok, false);

const storedCatalog: CatalogProduct[] = [
  {
    id: "s26",
    slug: "samsung-samsung-galaxy-s26-ultra-512gb-black",
    brand: "Samsung",
    name: "Galaxy S26 Ultra 512GB Black",
    priceCents: 337900,
    active: true,
  },
  {
    id: "iphone",
    slug: "apple-apple-iphone-16-128gb-black",
    brand: "Apple",
    name: "iPhone 16 128GB Black",
    priceCents: 149900,
    active: true,
  },
  {
    id: "switch",
    slug: "nintendo-nintendo-switch-2-console",
    brand: "Nintendo",
    name: "Switch 2 Console",
    priceCents: 79900,
    active: true,
  },
  {
    id: "retired-phone",
    slug: "samsung-samsung-galaxy-retired",
    brand: "Samsung",
    name: "Retired Galaxy",
    priceCents: 10000,
    active: false,
  },
];

assert.ok(
  doubledStoredSlugCandidates("samsung-galaxy-s26-ultra-512gb-black").includes(
    "samsung-samsung-galaxy-s26-ultra-512gb-black",
  ),
);
assert.equal(
  matchProductByClientSlug("samsung-galaxy-s26-ultra-512gb-black", storedCatalog)?.slug,
  "samsung-samsung-galaxy-s26-ultra-512gb-black",
);
assert.equal(
  matchProductByClientSlug("apple-apple-iphone-16-128gb-black", storedCatalog)?.id,
  "iphone",
);

const tamperedCanonicalPrice = 100;
const canonicalQuote = quoteLines(
  [
    { slug: "samsung-galaxy-s26-ultra-512gb-black", qty: 1, priceCents: tamperedCanonicalPrice } as {
      slug: string;
      qty: number;
    },
    { slug: "apple-iphone-16-128gb-black", qty: 2 },
    { slug: "nintendo-switch-2-console", qty: 1 },
  ],
  storedCatalog,
);
assert.equal(canonicalQuote.ok, true);
if (!canonicalQuote.ok) throw new Error("expected a canonical-slug quote");
assert.equal(canonicalQuote.lines[0].slug, "samsung-galaxy-s26-ultra-512gb-black");
assert.equal(canonicalQuote.lines[0].priceCents, 337900);
assert.equal(canonicalQuote.lines[0].productId, "s26");
assert.equal(canonicalQuote.lines[1].slug, "apple-iphone-16-128gb-black");
assert.equal(canonicalQuote.lines[1].lineCents, 149900 * 2);
assert.equal(canonicalQuote.lines[2].productId, "switch");
assert.equal(canonicalQuote.totalCents, 337900 + 149900 * 2 + 79900);
assert.notEqual(canonicalQuote.lines[0].priceCents, tamperedCanonicalPrice);

const storedQuote = quoteLines([{ slug: "nintendo-nintendo-switch-2-console", qty: 1 }], storedCatalog);
assert.equal(storedQuote.ok, true);
if (storedQuote.ok) {
  assert.equal(storedQuote.lines[0].slug, "nintendo-nintendo-switch-2-console");
  assert.equal(storedQuote.lines[0].priceCents, 79900);
}

const bothForms = quoteLines(
  [
    { slug: "samsung-galaxy-s26-ultra-512gb-black", qty: 1 },
    { slug: "samsung-samsung-galaxy-s26-ultra-512gb-black", qty: 1 },
  ],
  storedCatalog,
);
assert.equal(bothForms.ok, false);
if (!bothForms.ok) assert.equal(bothForms.status, 400);

const ambiguous = quoteLines([{ slug: "foo-bar", qty: 1 }], [
  { id: "a", slug: "foo-foo-bar", brand: "Foo", name: "Bar", priceCents: 1000, active: true },
  { id: "b", slug: "foo-bar-foo-bar", brand: "Foo Bar", name: "Bar", priceCents: 2000, active: true },
]);
assert.equal(ambiguous.ok, false);
if (!ambiguous.ok) assert.equal(ambiguous.status, 404);

const listed = listedPricesForClientSlugs(
  ["samsung-galaxy-s26-ultra-512gb-black", "samsung-galaxy-retired", "missing-product"],
  storedCatalog,
);
assert.deepEqual(listed, [{ slug: "samsung-galaxy-s26-ultra-512gb-black", priceCents: 337900 }]);

console.log("cart pricing checks passed");
