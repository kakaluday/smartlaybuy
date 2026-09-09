import { prisma } from "@/lib/db";
import previewCatalog from "../../data/catalog.json";

type PreviewItem=(typeof previewCatalog)[number];
const usePreview=!process.env.DATABASE_URL;
const slugify=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const previewProduct=(item:PreviewItem)=>({id:item.id,externalId:item.id,name:item.name,brand:item.brand,slug:`${slugify(item.name)}-${item.id.slice(-6)}`,description:item.desc??"",priceCents:Math.round(item.price*100),oldPriceCents:item.oldPrice?Math.round(item.oldPrice*100):null,rating:item.rating??0,reviews:item.reviews??0,imageUrl:item.img??"",galleryJson:JSON.stringify(item.gallery??[]),specsJson:JSON.stringify(item.specs??[]),bestSeller:Boolean(item.bestSeller),onSale:Boolean(item.saleTag),active:true,categoryId:item.category,createdAt:new Date(0),updatedAt:new Date(0),category:{id:item.category,slug:item.category,name:item.category.replace(/-/g," ").replace(/\b\w/g,(letter:string)=>letter.toUpperCase())}});
const previewProducts=previewCatalog.map(previewProduct);

export async function getFeaturedProducts(limit = 8) {
  if(usePreview)return [...previewProducts].sort((a,b)=>Number(b.bestSeller)-Number(a.bestSeller)||b.reviews-a.reviews).slice(0,limit);
  return prisma.product.findMany({
    where: { active: true },
    orderBy: [{ bestSeller: "desc" }, { reviews: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getProductsByCategory(slug: string, limit = 8) {
  if(usePreview)return previewProducts.filter((item)=>item.category.slug===slug).sort((a,b)=>b.reviews-a.reviews).slice(0,limit);
  return prisma.product.findMany({
    where: { active: true, category: { slug } },
    orderBy: [{ reviews: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getSaleProducts(limit = 8) {
  if(usePreview)return previewProducts.filter((item)=>item.onSale).sort((a,b)=>b.reviews-a.reviews).slice(0,limit);
  return prisma.product.findMany({
    where: { active: true, onSale: true },
    orderBy: [{ reviews: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getPopularProducts(limit = 8) {
  if(usePreview)return [...previewProducts].sort((a,b)=>b.reviews-a.reviews||b.rating-a.rating).slice(0,limit);
  return prisma.product.findMany({
    where: { active: true },
    orderBy: [{ reviews: "desc" }, { rating: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getNewArrivals(limit = 8) {
  if(usePreview)return [...previewProducts].reverse().slice(0,limit);
  return prisma.product.findMany({
    where: { active: true },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getCategories() {
  if(usePreview){const counts=new Map<string,number>();for(const item of previewProducts)counts.set(item.category.slug,(counts.get(item.category.slug)??0)+1);return [...counts].map(([slug,count])=>({id:slug,slug,name:slug.replace(/-/g," ").replace(/\b\w/g,(letter:string)=>letter.toUpperCase()),_count:{products:count}})).sort((a,b)=>a.name.localeCompare(b.name));}
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { products: true } },
    },
  });
}
