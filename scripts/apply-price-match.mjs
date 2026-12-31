/**
 * Apply every data/price-match-*.json file to Product.priceCents, in sorted
 * filename order.
 *
 * Idempotent. For each slug, write newPriceCents only when the row exists and
 * its current priceCents is still the expected old price. A price that is
 * already new is left alone. Anything else is skipped and logged so a change
 * made after this list was prepared is not overwritten.
 *
 * oldPriceCents is never written.
 *
 * Missing DATABASE_URL, a bad list, or a database error is logged and the
 * process exits 0. Hostinger runs this from `npm run build`; a failure here
 * must not stop `next build`.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { doubledStoredSlugCandidates, matchProductByClientSlug } from "./product-slug.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
const LIST_FILE_RE = /^price-match-.*\.json$/;

function listPriceMatchFiles() {
  const names = readdirSync(dataDir)
    .filter((name) => LIST_FILE_RE.test(name))
    .sort();
  if (names.length === 0) {
    throw new Error("no data/price-match-*.json files found");
  }
  return names.map((name) => ({ name, path: path.join(dataDir, name) }));
}

function loadEntries(listPath, fileName) {
  const raw = JSON.parse(readFileSync(listPath, "utf8"));
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error(`${fileName}: price list is empty or not an array`);
  }

  const bySlug = new Map();
  for (const [index, entry] of raw.entries()) {
    const slug = typeof entry?.slug === "string" ? entry.slug.trim() : "";
    if (!slug) throw new Error(`${fileName}: entry ${index} is missing a slug`);
    if (!Number.isInteger(entry.oldPriceCents) || entry.oldPriceCents <= 0) {
      throw new Error(`${fileName}: entry ${slug} has an invalid oldPriceCents`);
    }
    if (!Number.isInteger(entry.newPriceCents) || entry.newPriceCents <= 0) {
      throw new Error(`${fileName}: entry ${slug} has an invalid newPriceCents`);
    }

    const next = {
      slug,
      oldPriceCents: entry.oldPriceCents,
      newPriceCents: entry.newPriceCents,
    };
    const prev = bySlug.get(slug);
    if (
      prev &&
      (prev.oldPriceCents !== next.oldPriceCents || prev.newPriceCents !== next.newPriceCents)
    ) {
      throw new Error(`${fileName}: conflicting prices for ${slug}`);
    }
    bySlug.set(slug, next);
  }

  return [...bySlug.values()];
}

async function applyPrices(prisma, entries, fileName) {
  const counts = {
    updated: 0,
    "already-applied": 0,
    "skipped-mismatch": 0,
    "not-found": 0,
  };

  const candidates = new Set();
  for (const entry of entries) {
    candidates.add(entry.slug);
    for (const stored of doubledStoredSlugCandidates(entry.slug)) candidates.add(stored);
  }

  const current = await prisma.product.findMany({
    where: { slug: { in: [...candidates] } },
    select: { slug: true, brand: true, priceCents: true },
  });
  const priceBySlug = new Map(current.map((row) => [row.slug, row.priceCents]));

  for (const entry of entries) {
    const product = matchProductByClientSlug(entry.slug, current);
    const storedSlug = product?.slug;
    const priceCents = storedSlug === undefined ? undefined : priceBySlug.get(storedSlug);
    if (priceCents === undefined) {
      counts["not-found"] += 1;
      console.log(`apply-price-match: file=${fileName} not-found slug=${entry.slug}`);
      continue;
    }
    if (priceCents === entry.newPriceCents) {
      counts["already-applied"] += 1;
      continue;
    }
    if (priceCents !== entry.oldPriceCents) {
      counts["skipped-mismatch"] += 1;
      console.log(
        `apply-price-match: file=${fileName} skipped-mismatch slug=${entry.slug} current=${priceCents} expected=${entry.oldPriceCents}`,
      );
      continue;
    }

    const result = await prisma.product.updateMany({
      where: { slug: storedSlug, priceCents: entry.oldPriceCents },
      data: { priceCents: entry.newPriceCents },
    });
    if (result.count === 1) {
      counts.updated += 1;
      priceBySlug.set(storedSlug, entry.newPriceCents);
      continue;
    }

    const again = await prisma.product.findUnique({
      where: { slug: storedSlug },
      select: { priceCents: true },
    });
    if (!again) {
      counts["not-found"] += 1;
      console.log(`apply-price-match: file=${fileName} not-found slug=${entry.slug}`);
      continue;
    }
    if (again.priceCents === entry.newPriceCents) {
      counts["already-applied"] += 1;
      priceBySlug.set(storedSlug, entry.newPriceCents);
      continue;
    }
    counts["skipped-mismatch"] += 1;
    console.log(
      `apply-price-match: file=${fileName} skipped-mismatch slug=${entry.slug} current=${again.priceCents} expected=${entry.oldPriceCents}`,
    );
  }

  return counts;
}

function logSummary(fileName, counts) {
  console.log(
    `apply-price-match: file=${fileName} updated=${counts.updated} already-applied=${counts["already-applied"]} skipped-mismatch=${counts["skipped-mismatch"]} not-found=${counts["not-found"]}`,
  );
}

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("apply-price-match: DATABASE_URL is not set; skipping price update.");
    return;
  }

  const files = listPriceMatchFiles();
  const lists = files.map((file) => ({
    ...file,
    entries: loadEntries(file.path, file.name),
  }));

  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(
      async (tx) => {
        for (const list of lists) {
          const counts = await applyPrices(tx, list.entries, list.name);
          logSummary(list.name, counts);
        }
      },
      { timeout: 120_000 },
    );
  } finally {
    await prisma.$disconnect().catch((err) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`apply-price-match: disconnect failed: ${message}`);
    });
  }
}

main()
  .catch((err) => {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    console.error(`apply-price-match: failed; this run rolled back and did not change prices.\n${message}`);
  })
  .then(() => {
    process.exit(0);
  });
