/**
 * Chrisco-sourced catalogue items are not sold on Smart Laybuy.
 * Identify them by import id, slug, source URL, image host, or Chrisco specs.
 */

type ChriscoCandidate = {
  id?: string | null;
  externalId?: string | null;
  name?: string | null;
  brand?: string | null;
  slug?: string | null;
  href?: string | null;
  img?: string | null;
  imageUrl?: string | null;
  gallery?: unknown;
  galleryJson?: string | null;
  specs?: unknown;
  specsJson?: string | null;
  description?: string | null;
  desc?: string | null;
};

function startsWithChriscoId(value: string | null | undefined) {
  return Boolean(value && /^chrisco-/i.test(value.trim()));
}

function mentionsChrisco(value: unknown): boolean {
  if (typeof value === "string") return /chrisco/i.test(value);
  if (Array.isArray(value)) return value.some((entry) => mentionsChrisco(entry));
  if (value && typeof value === "object") {
    return Object.values(value).some((entry) => mentionsChrisco(entry));
  }
  return false;
}

export function isChriscoProduct(product: ChriscoCandidate) {
  if (startsWithChriscoId(product.externalId) || startsWithChriscoId(product.id)) return true;
  if (startsWithChriscoId(product.slug)) return true;
  if (/^chrisco$/i.test((product.brand || "").trim())) return true;

  if (mentionsChrisco(product.href)) return true;
  if (mentionsChrisco(product.img) || mentionsChrisco(product.imageUrl)) return true;
  if (mentionsChrisco(product.gallery) || mentionsChrisco(product.galleryJson)) return true;
  if (mentionsChrisco(product.specs) || mentionsChrisco(product.specsJson)) return true;
  if (mentionsChrisco(product.description) || mentionsChrisco(product.desc)) return true;

  return false;
}

/** Prisma `where` fragment that matches Chrisco-sourced catalogue rows. */
export const chriscoProductWhere = {
  OR: [
    { externalId: { startsWith: "chrisco-" } },
    { slug: { startsWith: "chrisco-" } },
    { brand: "Chrisco" },
    { imageUrl: { contains: "chrisco" } },
    { galleryJson: { contains: "chrisco" } },
    { specsJson: { contains: "Chrisco" } },
    { description: { contains: "chrisco" } },
  ],
};
