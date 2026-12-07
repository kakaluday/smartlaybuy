import { prisma } from "@/lib/db";
import { canonicalStoredSlug, slugify, unfoldDoubledPrefix } from "@/lib/slug";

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
