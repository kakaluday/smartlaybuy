import { prisma } from "@/lib/db";
import { canonicalStoredSlug, doubledStoredSlugCandidates, matchProductByClientSlug, slugify, unfoldDoubledPrefix } from "@/lib/slug";

const include = { category: true } as const;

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
        return { product: direct, canonical };
      }
    }
    return { product: direct, canonical: direct.slug };
  }

  const folded = unfoldDoubledPrefix(slug);
  if (folded) {
    const renamed = await prisma.product.findUnique({
      where: { slug: folded.deduped },
      include,
    });
    if (renamed && slugify(renamed.brand) === folded.prefix) {
      return {
        product: renamed,
        canonical: canonicalStoredSlug(renamed.brand, renamed.slug),
      };
    }

    const prefixHits = await prisma.product.findMany({
      where: { slug: { startsWith: folded.deduped } },
      include,
      take: 8,
    });
    const hit = prefixHits.find((product) => slugify(product.brand) === folded.prefix);
    if (hit) {
      return { product: hit, canonical: canonicalStoredSlug(hit.brand, hit.slug) };
    }
  }

  const candidates = await prisma.product.findMany({
    where: { slug: { contains: slug } },
    include,
    take: 40,
  });
  const match = candidates.find((product) => canonicalStoredSlug(product.brand, product.slug) === slug);
  if (match) return { product: match, canonical: slug };

  return null;
}

const checkoutSelect = {
  id: true,
  slug: true,
  name: true,
  brand: true,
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

  const rows = await loadCandidates([...candidates]);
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
