/**
 * Import Chrisco appliances from a scraped JSON file into Smart Laybuy.
 * Keeps Chrisco total prices; weekly options stay from $20 (src/lib/money.ts).
 *
 * Usage:
 *   node scripts/import-chrisco-appliances.mjs [path-to-raw.json]
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";
import { productSlug, slugify } from "./product-slug.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

const DEFAULT_RAW = path.join(__dirname, "..", "data", "chrisco-appliances-raw.json");
const OUT_FILE = path.join(__dirname, "..", "data", "chrisco-appliances.json");

function guessBrand(name) {
  const known = [
    "Samsung",
    "LG",
    "Haier",
    "Panasonic",
    "Bosch",
    "Fisher & Paykel",
    "Westinghouse",
    "Electrolux",
    "Hisense",
    "Sharp",
    "Miele",
    "Dyson",
    "Xiaomi",
    "Breville",
    "KitchenAid",
    "Ninja",
    "Shark",
    "Bissell",
    "Philips",
    "Sunbeam",
    "Tefal",
    "NutriBullet",
    "Cuisinart",
    "Russell Hobbs",
    "Sheffield",
    "Midea",
    "Imprasio",
    "Dometic",
    "Braun",
    "Oh Bubbles",
    "iGulu",
    "Bartesian",
    "Masterpro",
    "Davis & Waddell",
    "Staysharp",
  ];
  const lower = name.toLowerCase();
  for (const b of known) {
    if (lower.startsWith(b.toLowerCase())) return b;
  }
  const first = name.split(/\s+/)[0];
  return first && /^[A-Za-z]/.test(first) ? first : "Chrisco";
}

function loadRaw(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(text);
  // CDP wrapper: { result: { value: "<json string>" } }
  if (parsed?.result?.value && typeof parsed.result.value === "string") {
    return JSON.parse(parsed.result.value);
  }
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed.products)) return parsed.products;
  throw new Error("Unrecognized JSON shape — expected product array");
}

function toCatalogProduct(raw) {
  const code = String(raw.code);
  const total = Number(raw.total);
  const name = String(raw.name).trim();
  const img = String(raw.img || "").replace(/tr:w-\d+,h-\d+/i, "tr:w-800,h-800");
  const weekly = raw.weekly != null ? Number(raw.weekly) : null;
  const brand = guessBrand(name);

  return {
    id: `chrisco-${code}`,
    code,
    name,
    brand,
    category: "appliances",
    price: total,
    oldPrice: null,
    rating: 0,
    reviews: 0,
    img,
    gallery: img ? [img] : [],
    desc: `${name}. Available on Smart Laybuy from $20/week. Total price ${total.toLocaleString("en-NZ", { style: "currency", currency: "NZD" })}.`,
    specs: [
      ["Source code", code],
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
  const products = rawItems
    .filter((p) => p?.code && Number(p.total) > 0 && p.name)
    .map(toCatalogProduct)
    .filter((p) => !isChriscoHamper(p));

  // Dedupe by code
  const byId = new Map();
  for (const p of products) byId.set(p.id, p);
  const unique = [...byId.values()].sort((a, b) => b.price - a.price);

  console.log(`Loaded ${unique.length} appliances from ${rawPath}`);
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(unique, null, 2));

  const cat = await prisma.category.upsert({
    where: { slug: "appliances" },
    update: { name: "Appliances" },
    create: { slug: "appliances", name: "Appliances" },
  });

  // Soft-hide previous non-Chrisco appliances so the section matches Chrisco set
  const deactivated = await prisma.product.updateMany({
    where: {
      categoryId: cat.id,
      NOT: { externalId: { startsWith: "chrisco-" } },
      active: true,
    },
    data: { active: false },
  });
  if (deactivated.count) {
    console.log(`Deactivated ${deactivated.count} previous non-Chrisco appliances`);
  }

  const usedSlugs = new Set();
  let upserted = 0;

  for (const p of unique) {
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
        categoryId: cat.id,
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
        categoryId: cat.id,
      },
    });
    upserted += 1;
    if (upserted % 25 === 0) console.log(`… ${upserted}/${unique.length}`);
  }

  // Merge into catalog.json
  const catalogPath = path.join(__dirname, "..", "data", "catalog.json");
  if (fs.existsSync(catalogPath)) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    const kept = catalog.filter(
      (p) => !(typeof p.id === "string" && p.id.startsWith("chrisco-") && p.category === "appliances"),
    );
    // Drop inactive-category legacy appliances from catalog file too if they were appliances
    // Keep other categories; replace appliances entries with Chrisco set
    const withoutOldAppliances = kept.filter((p) => p.category !== "appliances");
    const merged = [...withoutOldAppliances, ...unique];
    fs.writeFileSync(catalogPath, JSON.stringify(merged, null, 2));
    console.log(`Updated catalog.json → ${merged.length} products`);
  }

  const count = await prisma.product.count({
    where: { categoryId: cat.id, active: true },
  });
  console.log(`Upserted ${upserted}. Active appliances in DB: ${count}`);
  console.log("Totals match Chrisco; weekly payments start from $20.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
