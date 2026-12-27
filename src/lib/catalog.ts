import { listedPricesForClientSlugs } from "@/lib/cart-pricing";
import { chriscoProductWhere, isChriscoProduct } from "@/lib/chrisco-products";
import { prisma } from "@/lib/db";
import { localizeGallery, resolveProductImage } from "@/lib/product-image";
import { findProductBySlug } from "@/lib/products";
import { canonicalStoredSlug, slugify as brandSlug, unfoldDoubledPrefix } from "@/lib/slug";
import previewCatalog from "../../data/catalog.json";

type PreviewItem=(typeof previewCatalog)[number];
const usePreview=!process.env.DATABASE_URL;
const slugify=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const previewProduct=(item:PreviewItem)=>({id:item.id,externalId:item.id,name:item.name,brand:item.brand,slug:`${slugify(item.name)}-${item.id.slice(-6)}`,description:item.desc??"",priceCents:Math.round(item.price*100),oldPriceCents:item.oldPrice?Math.round(item.oldPrice*100):null,rating:item.rating??0,reviews:item.reviews??0,imageUrl:item.img??"",galleryJson:JSON.stringify(item.gallery??[]),specsJson:JSON.stringify(item.specs??[]),bestSeller:Boolean(item.bestSeller),onSale:Boolean(item.saleTag),active:true,categoryId:item.category,createdAt:new Date(0),updatedAt:new Date(0),category:{id:item.category,slug:item.category,name:item.category.replace(/-/g," ").replace(/\b\w/g,(letter:string)=>letter.toUpperCase())}});
const previewProducts=previewCatalog.filter((item)=>!isChriscoProduct(item)).map(previewProduct).map(withLocalImages);
const listedProductWhere = { active: true, NOT: chriscoProductWhere };

/** Same rows the shop shows when DATABASE_URL is unset. Null when the database is configured. */
export function listedPreviewPrices(slugs: string[]) {
  if (process.env.DATABASE_URL) return null;
  return listedPricesForClientSlugs(slugs, previewProducts);
}

function withLocalImages<T extends { imageUrl: string; galleryJson: string; slug: string; externalId?: string; id?: string }>(product: T): T {
  const ids = { slug: product.slug, externalId: product.externalId, id: product.id };
  return {
    ...product,
    imageUrl: resolveProductImage(product.imageUrl, ids),
    galleryJson: localizeGallery(product.galleryJson, ids),
  };
}

export async function getFeaturedProducts(limit = 8) {
  if(usePreview)return [...previewProducts].sort((a,b)=>Number(b.bestSeller)-Number(a.bestSeller)||b.reviews-a.reviews).slice(0,limit);
  return prisma.product.findMany({
    where: listedProductWhere,
    orderBy: [{ bestSeller: "desc" }, { reviews: "desc" }],
    take: limit,
    include: { category: true },
  }).then((rows) => rows.map(withLocalImages));
}

export async function getProductsByCategory(slug: string, limit = 8) {
  if(usePreview)return previewProducts.filter((item)=>item.category.slug===slug).sort((a,b)=>b.reviews-a.reviews).slice(0,limit);
  return prisma.product.findMany({
    where: { ...listedProductWhere, category: { slug } },
    orderBy: [{ reviews: "desc" }],
    take: limit,
    include: { category: true },
  }).then((rows) => rows.map(withLocalImages));
}

export async function getSaleProducts(limit = 8) {
  if(usePreview)return previewProducts.filter((item)=>item.onSale).sort((a,b)=>b.reviews-a.reviews).slice(0,limit);
  return prisma.product.findMany({
    where: { ...listedProductWhere, onSale: true },
    orderBy: [{ reviews: "desc" }],
    take: limit,
    include: { category: true },
  }).then((rows) => rows.map(withLocalImages));
}

export async function getPopularProducts(limit = 8) {
  if(usePreview)return [...previewProducts].sort((a,b)=>b.reviews-a.reviews||b.rating-a.rating).slice(0,limit);
  return prisma.product.findMany({
    where: listedProductWhere,
    orderBy: [{ reviews: "desc" }, { rating: "desc" }],
    take: limit,
    include: { category: true },
  }).then((rows) => rows.map(withLocalImages));
}

export async function getNewArrivals(limit = 8) {
  if(usePreview)return [...previewProducts].reverse().slice(0,limit);
  return prisma.product.findMany({
    where: listedProductWhere,
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: { category: true },
  }).then((rows) => rows.map(withLocalImages));
}

export async function getCategories() {
  if(usePreview){const counts=new Map<string,number>();for(const item of previewProducts)counts.set(item.category.slug,(counts.get(item.category.slug)??0)+1);return [...counts].map(([slug,count])=>({id:slug,slug,name:slug.replace(/-/g," ").replace(/\b\w/g,(letter:string)=>letter.toUpperCase()),_count:{products:count}})).sort((a,b)=>a.name.localeCompare(b.name));}
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { products: { where: listedProductWhere } } },
    },
  });
  return categories.filter((category) => category._count.products > 0);
}

type CatalogSearch = {
  q?: string;
  category?: string;
  onSale?: boolean;
  bestSeller?: boolean;
  sort?: string;
};

export async function searchProducts(opts: CatalogSearch) {
  if (usePreview) {
    const q = opts.q?.trim().toLowerCase();
    let items = previewProducts.filter((item) => {
      if (opts.onSale && !item.onSale) return false;
      if (opts.bestSeller && !item.bestSeller) return false;
      if (opts.category && item.category.slug !== opts.category) return false;
      if (q && !`${item.name} ${item.brand} ${item.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (opts.sort === "newest") items = [...items].reverse();
    else {
      items = [...items].sort(
        (a, b) =>
          Number(b.bestSeller) - Number(a.bestSeller) || b.priceCents - a.priceCents || a.name.localeCompare(b.name),
      );
    }
    return items.slice(0, 200);
  }

  return prisma.product.findMany({
    where: {
      ...listedProductWhere,
      ...(opts.onSale ? { onSale: true } : {}),
      ...(opts.bestSeller ? { bestSeller: true } : {}),
      ...(opts.category ? { category: { slug: opts.category } } : {}),
      ...(opts.q?.trim()
        ? {
            OR: [
              { name: { contains: opts.q.trim() } },
              { brand: { contains: opts.q.trim() } },
              { description: { contains: opts.q.trim() } },
            ],
          }
        : {}),
    },
    orderBy:
      opts.sort === "newest"
        ? [{ createdAt: "desc" }]
        : [{ bestSeller: "desc" }, { priceCents: "desc" }, { name: "asc" }],
    take: 200,
    include: { category: true },
  }).then((rows) => rows.map(withLocalImages));
}

function resolvePreviewProduct(slug: string) {
  const direct = previewProducts.find((item) => item.slug === slug);
  if (direct) {
    const canonical = canonicalStoredSlug(direct.brand, direct.slug);
    const owner = previewProducts.find((item) => item.slug === canonical);
    if (!owner || owner.id === direct.id) return { product: direct, canonical };
    return { product: direct, canonical: direct.slug };
  }

  const folded = unfoldDoubledPrefix(slug);
  if (folded) {
    const renamed = previewProducts.find(
      (item) => item.slug === folded.deduped && brandSlug(item.brand) === folded.prefix,
    );
    if (renamed) return { product: renamed, canonical: canonicalStoredSlug(renamed.brand, renamed.slug) };
  }

  const match = previewProducts.find((item) => canonicalStoredSlug(item.brand, item.slug) === slug);
  if (match) return { product: match, canonical: slug };
  return null;
}

export async function getProductBySlug(slug: string) {
  const resolved = usePreview ? resolvePreviewProduct(slug) : await findProductBySlug(slug);
  if (!resolved || isChriscoProduct(resolved.product)) return null;
  return { ...resolved, product: withLocalImages(resolved.product) };
}
