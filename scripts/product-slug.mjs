/**
 * Keep in sync with src/lib/slug.ts (productSlug / slugify).
 * Used by the Chrisco import scripts, which run as plain Node modules.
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
