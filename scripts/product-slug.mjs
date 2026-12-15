/**
 * Keep in sync with src/lib/slug.ts (productSlug / slugify / canonicalStoredSlug).
 * Used by the Chrisco import scripts and apply-price-match, which run as plain Node modules.
 */

export function slugify(input) {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function limitSlug(slug) {
  return slug.slice(0, 80).replace(/-$/g, "");
}

export function productSlug(brand, name) {
  const brandSlug = slugify(brand);
  const nameSlug = slugify(name);
  if (!brandSlug) return limitSlug(nameSlug);
  if (!nameSlug) return limitSlug(brandSlug);
  if (nameSlug === brandSlug || nameSlug.startsWith(`${brandSlug}-`)) return limitSlug(nameSlug);
  return limitSlug(`${brandSlug}-${nameSlug}`);
}

/** Public slug for a product already stored with a possibly doubled brand prefix. */
export function canonicalStoredSlug(brand, storedSlug) {
  const brandSlug = slugify(brand);
  if (!brandSlug) return storedSlug;
  const doubled = `${brandSlug}-${brandSlug}`;
  if (storedSlug === doubled) return brandSlug;
  if (storedSlug.startsWith(`${doubled}-`)) {
    return `${brandSlug}-${storedSlug.slice(doubled.length + 1)}`;
  }
  return storedSlug;
}

/** Stored slug guesses for a public slug whose brand prefix was saved twice. */
export function doubledStoredSlugCandidates(slug) {
  const parts = String(slug).split("-").filter(Boolean);
  const candidates = [];
  for (let n = 1; n <= parts.length; n += 1) {
    const prefix = parts.slice(0, n).join("-");
    candidates.push(`${prefix}-${slug}`);
  }
  return candidates;
}

/**
 * Exact Product.slug wins. Otherwise the unique row whose public slug equals
 * the requested slug. Ambiguous matches return null.
 */
export function matchProductByClientSlug(requestedSlug, products) {
  const exact = products.find((product) => product.slug === requestedSlug);
  if (exact) return exact;

  const hits = new Map();
  for (const product of products) {
    if (!product.brand) continue;
    if (canonicalStoredSlug(product.brand, product.slug) !== requestedSlug) continue;
    hits.set(product.slug, product);
  }
  if (hits.size !== 1) return null;
  return [...hits.values()][0];
}
