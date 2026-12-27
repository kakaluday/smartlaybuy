/**
 * Hide Chrisco hampers in MySQL so they cannot be listed or checked out.
 *
 * Idempotent. Safe to run from `npm run build`: a missing DATABASE_URL or a
 * database error is logged and the process still exits 0 so Hostinger can
 * finish `next build`. Runtime catalogue queries also skip these rows.
 */
import { PrismaClient } from "@prisma/client";

const HAMPER_EXTERNAL_IDS = ["chrisco-3562"];
const HAMPER_SLUGS = ["the-big-household-bundle"];
const HAMPER_CATEGORY_SLUGS = ["hamper", "hampers"];

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("hide-chrisco-hampers: DATABASE_URL is not set; skipping.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    const result = await prisma.product.updateMany({
      where: {
        active: true,
        OR: [
          { externalId: { in: HAMPER_EXTERNAL_IDS } },
          { slug: { in: HAMPER_SLUGS } },
          { name: { contains: "hamper" } },
          { category: { slug: { in: HAMPER_CATEGORY_SLUGS } } },
        ],
      },
      data: { active: false },
    });
    console.log(`hide-chrisco-hampers: deactivated=${result.count}`);
  } finally {
    await prisma.$disconnect().catch((err) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`hide-chrisco-hampers: disconnect failed: ${message}`);
    });
  }
}

main()
  .catch((err) => {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    console.error(`hide-chrisco-hampers: failed; catalogue rows were left unchanged.\n${message}`);
  })
  .then(() => {
    process.exit(0);
  });
