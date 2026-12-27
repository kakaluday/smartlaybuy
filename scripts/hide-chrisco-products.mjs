/**
 * Hide every Chrisco-sourced product in MySQL so it cannot be listed or checked out.
 *
 * Idempotent. Safe to run from `npm run build`: a missing DATABASE_URL or a
 * database error is logged and the process still exits 0 so Hostinger can
 * finish `next build`. Runtime catalogue queries also skip these rows.
 * Laybuy contracts are left unchanged.
 */
import { PrismaClient } from "@prisma/client";

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("hide-chrisco-products: DATABASE_URL is not set; skipping.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    const result = await prisma.product.updateMany({
      where: {
        active: true,
        OR: [
          { externalId: { startsWith: "chrisco-" } },
          { slug: { startsWith: "chrisco-" } },
          { brand: "Chrisco" },
          { imageUrl: { contains: "chrisco" } },
          { galleryJson: { contains: "chrisco" } },
          { specsJson: { contains: "Chrisco" } },
          { description: { contains: "chrisco" } },
        ],
      },
      data: { active: false },
    });
    console.log(`hide-chrisco-products: deactivated=${result.count}`);
  } finally {
    await prisma.$disconnect().catch((err) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`hide-chrisco-products: disconnect failed: ${message}`);
    });
  }
}

main()
  .catch((err) => {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    console.error(`hide-chrisco-products: failed; catalogue rows were left unchanged.\n${message}`);
  })
  .then(() => {
    process.exit(0);
  });
