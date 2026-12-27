/**
 * Import a Chrisco scrape batch (Apple / Samsung S26 / Electronics / etc.)
 * into Smart Laybuy. Keeps Chrisco totals; weekly from $20 site-wide.
 *
 * Usage:
 *   node scripts/import-chrisco-batch.mjs [path-to-raw.json]
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import { productSlug, slugify } from "./product-slug.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

const DEFAULT_RAW = path.join(__dirname, "..", "data", "chrisco-batch-raw.json");
const OUT_FILE = path.join(__dirname, "..", "data", "chrisco-batch.json");

function categoryName(slug) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function guessBrand(name) {
  const known = [
    "Samsung",
    "Apple",
    "Google",
    "Sony",
    "LG",
    "Hisense",
    "Panasonic",
    "Microsoft",
    "Nintendo",
    "Beats",
    "Bose",
    "JBL",
    "Sony",
    "Huawei",
    "Xiaomi",
    "OnePlus",
    "Oppo",
    "Nokia",
    "TCL",
    "Toshiba",
    "Asus",
    "Acer",
    "HP",
    "Dell",
    "Lenovo",
    "MSI",
    "Razer",
    "Meta",
    "Canon",
    "Nikon",
    "GoPro",
    "DJI",
    "Fitbit",
    "Garmin",
  ];
  const lower = name.toLowerCase();
  if (/iphone|ipad|macbook|airpods|apple watch|imac|mac mini|mac studio/i.test(name)) {
    return "Apple";
  }
  for (const b of known) {
    if (lower.startsWith(b.toLowerCase())) return b;
  }
  const first = name.split(/\s+/)[0];
  return first && /^[A-Za-z]/.test(first) ? first : "Chrisco";
}

function loadRaw(filePath) {
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (parsed?.result?.value && typeof parsed.result.value === "string") {
    return JSON.parse(parsed.result.value);
  }
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed.products)) return parsed.products;
  throw new Error("Unrecognized JSON shape");
}

function toProduct(raw) {
  const code = String(raw.code);
  const total = Number(raw.total);
  const name = String(raw.name).trim();
  const img = String(raw.img || "").replace(/tr:w-\d+,h-\d+/i, "tr:w-800,h-800");
  const weekly = raw.weekly != null ? Number(raw.weekly) : null;
  const brand = guessBrand(name);
  const category = String(raw.category || "electronics");
  const source = String(raw.source || "chrisco");

  return {
    id: `chrisco-${code}`,
    code,
    name,
    brand,
    category,
    source,
    price: total,
    oldPrice: null,
    rating: 0,
    reviews: 0,
    img,
    gallery: img ? [img] : [],
    desc: `${name}. Available on Smart Laybuy from $20/week. Total price ${total.toLocaleString("en-NZ", { style: "currency", currency: "NZD" })}.`,
    specs: [
      ["Source code", code],
      ["Import", source],
      ...(weekly != null ? [["Chrisco weekly (13 wks)", `$${weekly.toFixed(2)}`]] : []),
      ["Min weekly", "$20.00"],
    ],
    href: raw.href || "",
    bestSeller: false,
    saleTag: false,
  };
}

function isChriscoHamper(product) {
  const href = String(product.href || "");
  if (/chrisco\.co\.nz\/hamper\//i.test(href) && !/\/hamper\/mix-match\//i.test(href)) return true;
  if (/\bhamper\b/i.test(String(product.name || ""))) return true;
  if (/^hampers?$/i.test(String(product.category || ""))) return true;
  return product.id === "chrisco-3562";
}

async function main() {
  const rawPath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_RAW;
  if (!fs.existsSync(rawPath)) {
    console.error(`Missing ${rawPath}`);
    process.exit(1);
  }

  const rawItems = loadRaw(rawPath);
  const byId = new Map();
  for (const raw of rawItems) {
    if (!raw?.code || !(Number(raw.total) > 0) || !raw.name) continue;
    const p = toProduct(raw);
    if (isChriscoHamper(p)) continue;
    byId.set(p.id, p);
  }
  const products = [...byId.values()].sort((a, b) => b.price - a.price);
  console.log(`Loaded ${products.length} products`);

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(products, null, 2));

  const categorySlugs = [...new Set(products.map((p) => p.category))];
  const categoryMap = new Map();
  for (const slug of categorySlugs) {
    const cat = await prisma.category.upsert({
      where: { slug },
      update: { name: categoryName(slug) },
      create: { slug, name: categoryName(slug) },
    });
    categoryMap.set(slug, cat.id);
  }

  const usedSlugs = new Set(
    (
      await prisma.product.findMany({
        where: { NOT: { externalId: { startsWith: "chrisco-" } } },
        select: { slug: true },
      })
    ).map((p) => p.slug),
  );

  let upserted = 0;
  for (const p of products) {
    let slug = productSlug(p.brand, p.name) || slugify(p.id).slice(0, 80);
    if (usedSlugs.has(slug)) slug = `${slug}-${p.code}`;
    usedSlugs.add(slug);

    await prisma.product.upsert({
      where: { externalId: p.id },
      update: {
        name: p.name,
        brand: p.brand,
        slug,
        description: p.desc,
        priceCents: Math.round(p.price * 100),
        oldPriceCents: null,
        rating: 0,
        reviews: 0,
        imageUrl: p.img || "/placeholder-product.png",
        galleryJson: JSON.stringify(p.gallery ?? []),
        specsJson: JSON.stringify(p.specs ?? []),
        bestSeller: false,
        onSale: false,
        active: true,
        categoryId: categoryMap.get(p.category),
      },
      create: {
        externalId: p.id,
        name: p.name,
        brand: p.brand,
        slug,
        description: p.desc,
        priceCents: Math.round(p.price * 100),
        oldPriceCents: null,
        rating: 0,
        reviews: 0,
        imageUrl: p.img || "/placeholder-product.png",
        galleryJson: JSON.stringify(p.gallery ?? []),
        specsJson: JSON.stringify(p.specs ?? []),
        bestSeller: false,
        onSale: false,
        active: true,
        categoryId: categoryMap.get(p.category),
      },
    });
    upserted += 1;
    if (upserted % 50 === 0) console.log(`… ${upserted}/${products.length}`);
  }

  const catalogPath = path.join(__dirname, "..", "data", "catalog.json");
  if (fs.existsSync(catalogPath)) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    const batchIds = new Set(products.map((p) => p.id));
    const kept = catalog.filter((p) => !batchIds.has(p.id));
    const merged = [...kept, ...products];
    fs.writeFileSync(catalogPath, JSON.stringify(merged, null, 2));
    console.log(`Updated catalog.json → ${merged.length} products`);
  }

  const counts = {};
  for (const slug of categorySlugs) {
    counts[slug] = await prisma.product.count({
      where: { category: { slug }, active: true, externalId: { startsWith: "chrisco-" } },
    });
  }
  console.log(`Upserted ${upserted}`);
  console.log("Active Chrisco products by category:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
