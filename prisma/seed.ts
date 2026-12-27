import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { sanitizeCustomerFacingBrand, sanitizeSpecsJson, stripCustomerFacingChriscoWording } from "../src/lib/sanitize-chrisco-wording";
import { productSlug, slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

type RawProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  oldPrice: number | null;
  rating: number;
  reviews: number;
  img: string;
  gallery: string[];
  desc: string;
  specs: [string, string][];
  bestSeller?: boolean;
  saleTag?: boolean;
};

function categoryName(slug: string) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function main() {
  const catalogPath = path.join(process.cwd(), "data", "catalog.json");
  if (!fs.existsSync(catalogPath)) {
    throw new Error("Missing data/catalog.json — run: npm run export:catalog");
  }

  const products = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as RawProduct[];
  console.log(`Seeding ${products.length} products…`);

  const categorySlugs = [...new Set(products.map((p) => p.category))];
  const categoryMap = new Map<string, string>();

  for (const slug of categorySlugs) {
    const cat = await prisma.category.upsert({
      where: { slug },
      update: { name: categoryName(slug) },
      create: { slug, name: categoryName(slug) },
    });
    categoryMap.set(slug, cat.id);
  }

  const usedSlugs = new Set<string>();
  let upserted = 0;

  for (const p of products) {
    const name = stripCustomerFacingChriscoWording(p.name) || p.name;
    const brand = sanitizeCustomerFacingBrand(p.brand);
    const description = stripCustomerFacingChriscoWording(p.desc || "") || p.desc || "";
    const specsJson = sanitizeSpecsJson(JSON.stringify(p.specs ?? []));
    let slug = productSlug(p.brand, p.name) || slugify(p.id).slice(0, 80);
    if (usedSlugs.has(slug)) slug = `${slug}-${upserted}`;
    usedSlugs.add(slug);

    await prisma.product.upsert({
      where: { externalId: p.id },
      update: {
        name,
        brand,
        slug,
        description,
        priceCents: Math.round(p.price * 100),
        oldPriceCents: p.oldPrice != null ? Math.round(p.oldPrice * 100) : null,
        rating: p.rating ?? 0,
        reviews: p.reviews ?? 0,
        imageUrl: p.img,
        galleryJson: JSON.stringify(p.gallery ?? []),
        specsJson,
        bestSeller: Boolean(p.bestSeller),
        onSale: Boolean(p.saleTag),
        categoryId: categoryMap.get(p.category)!,
      },
      create: {
        externalId: p.id,
        name,
        brand,
        slug,
        description,
        priceCents: Math.round(p.price * 100),
        oldPriceCents: p.oldPrice != null ? Math.round(p.oldPrice * 100) : null,
        rating: p.rating ?? 0,
        reviews: p.reviews ?? 0,
        imageUrl: p.img,
        galleryJson: JSON.stringify(p.gallery ?? []),
        specsJson,
        bestSeller: Boolean(p.bestSeller),
        onSale: Boolean(p.saleTag),
        categoryId: categoryMap.get(p.category)!,
      },
    });
    upserted += 1;
  }

  console.log(`Done. Upserted ${upserted} products across ${categorySlugs.length} categories.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
