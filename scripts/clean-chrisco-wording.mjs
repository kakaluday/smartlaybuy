/**
 * Strip customer-facing "Chrisco" / "Chrisco hamper" wording from Product rows,
 * then restore Chrisco-sourced products that a Hostinger preview build hid.
 *
 * Wording cleanup does not change slug, externalId, imageUrl, or galleryJson.
 * Reactivation only sets active = true on Chrisco-sourced rows:
 *   externalId LIKE 'chrisco-%'
 *   OR slug LIKE 'chrisco-%'
 *   OR imageUrl LIKE '%chrisco%'
 *   OR galleryJson LIKE '%chrisco%'
 * Non-Chrisco discontinued products are left inactive.
 *
 * Idempotent. Safe to run from `npm run build`: a missing DATABASE_URL or a
 * database error is logged and the process still exits 0.
 */
import { PrismaClient } from "@prisma/client";

const CUSTOMER_WORDING = /chrisco|hamper/i;

/** Matches every Chrisco-sourced catalogue row without using customer-facing name/brand text. */
const CHRISCO_SOURCED_PRODUCT = {
  OR: [
    { externalId: { startsWith: "chrisco-" } },
    { slug: { startsWith: "chrisco-" } },
    { imageUrl: { contains: "chrisco" } },
    { galleryJson: { contains: "chrisco" } },
  ],
};

function tidyRemovedWording(value) {
  return String(value ?? "")
    .replace(/\bchrisco\s+hampers?\b/gi, " ")
    .replace(/\bchrisco\b/gi, " ")
    .replace(/\bhampers?\b/gi, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/^[\s,.;:!?/-]+|[\s,.;:!?/-]+$/g, "")
    .trim();
}

function stripCustomerFacingChriscoWording(value) {
  const text = String(value ?? "");
  if (!CUSTOMER_WORDING.test(text)) return text;
  return tidyRemovedWording(text);
}

function sanitizeBrand(brand) {
  if (!CUSTOMER_WORDING.test(brand)) return brand;
  const cleaned = tidyRemovedWording(brand);
  if (cleaned) return cleaned;
  return "Smart Laybuy";
}

function sanitizeSpecsJson(specsJson) {
  if (!CUSTOMER_WORDING.test(specsJson)) return specsJson;
  try {
    const parsed = JSON.parse(specsJson);
    if (!Array.isArray(parsed)) return specsJson;
    return JSON.stringify(
      parsed.map((row) => {
        if (!Array.isArray(row) || row.length < 2) return row;
        const label = String(row[0] ?? "");
        const value = String(row[1] ?? "");
        if (!CUSTOMER_WORDING.test(label) && !CUSTOMER_WORDING.test(value)) return row;
        const cleanedLabel = stripCustomerFacingChriscoWording(label);
        const titledLabel = cleanedLabel ? cleanedLabel.charAt(0).toUpperCase() + cleanedLabel.slice(1) : label;
        const cleanedValue = CUSTOMER_WORDING.test(value) ? stripCustomerFacingChriscoWording(value) || value : value;
        return [titledLabel, cleanedValue];
      }),
    );
  } catch {
    return specsJson;
  }
}

function needsCleaning(product) {
  return CUSTOMER_WORDING.test(`${product.name}\n${product.brand}\n${product.description}\n${product.specsJson}`);
}

async function cleanCustomerFacingWording(prisma) {
  const products = await prisma.product.findMany({
    select: { id: true, name: true, brand: true, description: true, specsJson: true },
  });
  let updated = 0;
  for (const product of products) {
    if (!needsCleaning(product)) continue;
    const name = stripCustomerFacingChriscoWording(product.name) || product.name;
    const brand = sanitizeBrand(product.brand);
    const description = stripCustomerFacingChriscoWording(product.description) || product.description;
    const specsJson = sanitizeSpecsJson(product.specsJson);
    if (
      name === product.name &&
      brand === product.brand &&
      description === product.description &&
      specsJson === product.specsJson
    ) {
      continue;
    }
    await prisma.product.update({
      where: { id: product.id },
      data: { name, brand, description, specsJson },
    });
    updated += 1;
  }
  console.log(`clean-chrisco-wording: updated=${updated}`);
}

async function reactivateChriscoSourcedProducts(prisma) {
  const matched = await prisma.product.count({ where: CHRISCO_SOURCED_PRODUCT });
  const inactive = await prisma.product.count({
    where: { AND: [CHRISCO_SOURCED_PRODUCT, { active: false }] },
  });
  const result = await prisma.product.updateMany({
    where: { AND: [CHRISCO_SOURCED_PRODUCT, { active: false }] },
    data: { active: true },
  });
  console.log(
    `clean-chrisco-wording: chrisco-sourced matched=${matched} inactive=${inactive} reactivated=${result.count}`,
  );
}

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("clean-chrisco-wording: DATABASE_URL is not set; skipping.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    await cleanCustomerFacingWording(prisma);
    await reactivateChriscoSourcedProducts(prisma);
  } finally {
    await prisma.$disconnect().catch((err) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`clean-chrisco-wording: disconnect failed: ${message}`);
    });
  }
}

main()
  .catch((err) => {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    console.error(`clean-chrisco-wording: failed; product rows were left unchanged.\n${message}`);
  })
  .then(() => {
    process.exit(0);
  });
