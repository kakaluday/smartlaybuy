/** URL slugs for catalogue products. Keep scripts/product-slug.mjs in sync. */

export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function limitSlug(slug: string) {
  return slug.slice(0, 80).replace(/-$/g, "");
}

/**
 * Build a product slug from brand + name.
 * If the name already starts with the brand, the brand is not repeated
 * (`Apple` + `Apple iPhone 15` → `apple-iphone-15`, not `apple-apple-iphone-15`).
 */
export function productSlug(brand: string, name: string) {
  const brandSlug = slugify(brand);
  const nameSlug = slugify(name);
  if (!brandSlug) return limitSlug(nameSlug);
  if (!nameSlug) return limitSlug(brandSlug);
  if (nameSlug === brandSlug || nameSlug.startsWith(`${brandSlug}-`)) return limitSlug(nameSlug);
  return limitSlug(`${brandSlug}-${nameSlug}`);
}

/** Public slug for a product already stored with a possibly doubled brand prefix. */
export function canonicalStoredSlug(brand: string, storedSlug: string) {
  const brandSlug = slugify(brand);
  if (!brandSlug) return storedSlug;
  const doubled = `${brandSlug}-${brandSlug}`;
  if (storedSlug === doubled) return brandSlug;
  if (storedSlug.startsWith(`${doubled}-`)) {
    return `${brandSlug}-${storedSlug.slice(doubled.length + 1)}`;
  }
  return storedSlug;
}

/**
 * If a URL repeats its first hyphen-token (`apple-apple-iphone` → `apple-iphone`),
 * return that shorter form. Callers must still check the prefix matches the product brand.
 */
export function unfoldDoubledPrefix(slug: string): { prefix: string; deduped: string } | null {
  const parts = slug.split("-").filter(Boolean);
  for (let n = 1; n <= Math.floor(parts.length / 2); n += 1) {
    const prefix = parts.slice(0, n).join("-");
    const next = parts.slice(n, n * 2).join("-");
    if (prefix === next) {
      const deduped = parts.slice(n).join("-");
      if (deduped) return { prefix, deduped };
    }
  }
  return null;
}
