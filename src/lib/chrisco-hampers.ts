/**
 * Chrisco Christmas / food / grocery / gift hampers are not sold on Smart Laybuy.
 * Mix-and-match Chrisco appliances that happen to live under /hamper/mix-match/
 * stay in the catalogue.
 */

export const CHRISCO_HAMPER_EXTERNAL_IDS = ["chrisco-3562"] as const;
export const CHRISCO_HAMPER_SLUGS = ["the-big-household-bundle"] as const;
export const CHRISCO_HAMPER_CATEGORY_SLUGS = ["hamper", "hampers"] as const;

const HAMPER_IDS = new Set<string>(CHRISCO_HAMPER_EXTERNAL_IDS);
const HAMPER_SLUGS = new Set<string>(CHRISCO_HAMPER_SLUGS);
const HAMPER_CATEGORIES = new Set<string>(CHRISCO_HAMPER_CATEGORY_SLUGS);

type HamperCandidate = {
  id?: string | null;
  externalId?: string | null;
  name?: string | null;
  slug?: string | null;
  href?: string | null;
  description?: string | null;
  desc?: string | null;
  category?: string | { slug?: string | null } | null;
};

function categorySlug(category: HamperCandidate["category"]) {
  if (!category) return "";
  if (typeof category === "string") return category;
  return category.slug ?? "";
}

function isChriscoHamperHref(href: string) {
  if (!/chrisco\.co\.nz\/hamper\//i.test(href)) return false;
  return !/\/hamper\/mix-match\//i.test(href);
}

export function isChriscoHamper(product: HamperCandidate) {
  const externalId = (product.externalId || product.id || "").trim();
  if (externalId && HAMPER_IDS.has(externalId)) return true;

  const slug = (product.slug || "").trim().toLowerCase();
  if (slug && HAMPER_SLUGS.has(slug)) return true;

  const category = categorySlug(product.category).trim().toLowerCase();
  if (category && HAMPER_CATEGORIES.has(category)) return true;

  const name = product.name || "";
  if (/\bhamper\b/i.test(name)) return true;

  const href = product.href || "";
  if (href && isChriscoHamperHref(href)) return true;

  const description = product.description || product.desc || "";
  if (/\bhamper\b/i.test(description)) return true;

  return false;
}

/** Prisma `where` fragment that matches listed Chrisco hampers. */
export const chriscoHamperWhere = {
  OR: [
    { externalId: { in: [...CHRISCO_HAMPER_EXTERNAL_IDS] } },
    { slug: { in: [...CHRISCO_HAMPER_SLUGS] } },
    { name: { contains: "hamper" } },
    { category: { slug: { in: [...CHRISCO_HAMPER_CATEGORY_SLUGS] } } },
  ],
};
