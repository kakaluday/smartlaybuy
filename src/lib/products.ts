import { isChriscoProduct } from "@/lib/chrisco-products";
import { prisma } from "@/lib/db";
import { canonicalStoredSlug, doubledStoredSlugCandidates, matchProductByClientSlug, slugify, unfoldDoubledPrefix } from "@/lib/slug";

const include = { category: true } as const;

function listedResolved<T extends { name: string; slug: string; brand?: string | null; externalId?: string | null; description?: string | null; imageUrl?: string | null; galleryJson?: string | null; specsJson?: string | null }>(
  resolved: { product: T; canonical: string } | null,
) {
  if (!resolved || isChriscoProduct(resolved.product)) return null;
  return resolved;
}

export async function findProductBySlug(slug: string) {
  const direct = await prisma.product.findUnique({ where: { slug }, include });
  if (direct) {
    const canonical = canonicalStoredSlug(direct.brand, direct.slug);
    if (canonical !== direct.slug) {
      const owner = await prisma.product.findUnique({
        where: { slug: canonical },
        select: { id: true },
      });
      if (!owner || owner.id === direct.id) {
        return listedResolved({ product: direct, canonical });
      }
    }
    return listedResolved({ product: direct, canonical: direct.slug });
  }

  const folded = unfoldDoubledPrefix(slug);
  if (folded) {
    const renamed = await prisma.product.findUnique({
      where: { slug: folded.deduped },
      include,
    });
    if (renamed && slugify(renamed.brand) === folded.prefix) {
      return listedResolved({
        product: renamed,
        canonical: canonicalStoredSlug(renamed.brand, renamed.slug),
      });
    }

    const prefixHits = await prisma.product.findMany({
      where: { slug: { startsWith: folded.deduped } },
      include,
      take: 8,
    });
    const hit = prefixHits.find((product) => slugify(product.brand) === folded.prefix);
    if (hit) {
      return listedResolved({ product: hit, canonical: canonicalStoredSlug(hit.brand, hit.slug) });
    }
  }

  const candidates = await prisma.product.findMany({
    where: { slug: { contains: slug } },
    include,
    take: 40,
  });
  const match = candidates.find((product) => canonicalStoredSlug(product.brand, product.slug) === slug);
  if (match) return listedResolved({ product: match, canonical: slug });

  return null;
}

const checkoutSelect = {
  id: true,
  externalId: true,
  slug: true,
  name: true,
  brand: true,
  imageUrl: true,
  galleryJson: true,
  specsJson: true,
  priceCents: true,
  active: true,
} as const;

/**
 * One indexed lookup for every slug a cart sent.
 * Tries Product.slug itself, then the brand-doubled forms, and keeps a row only
 * when it is the exact slug or the unique public-slug match.
 */
export async function findProductsByClientSlugs(slugs: string[]) {
  const requested = [...new Set(slugs)];
  const candidates = new Set<string>();
  for (const slug of requested) {
    candidates.add(slug);
    for (const stored of doubledStoredSlugCandidates(slug)) candidates.add(stored);
  }

  if (candidates.size === 0) return new Map<string, Awaited<ReturnType<typeof loadCandidates>>[number]>();

  const rows = (await loadCandidates([...candidates])).map((product) =>
    isChriscoProduct(product) ? { ...product, active: false } : product,
  );
  const resolved = new Map<string, (typeof rows)[number]>();
  for (const slug of requested) {
    const product = matchProductByClientSlug(slug, rows);
    if (product) resolved.set(slug, product);
  }
  return resolved;
}

function loadCandidates(slugs: string[]) {
  return prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: checkoutSelect,
  });
}
