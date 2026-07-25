import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  q?: string;
  category?: string;
  onSale?: string;
}>;

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = params.q?.trim();
  const category = params.category;
  const onSale = params.onSale === "1";

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(onSale ? { onSale: true } : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { brand: { contains: q } },
              { description: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: [{ bestSeller: "desc" }, { reviews: "desc" }],
    take: 48,
    include: { category: true },
  });

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Shop</h1>
          <p className="mt-2 text-[var(--muted)]">
            {products.length} products{q ? ` for “${q}”` : ""}
            {category ? ` in ${category}` : ""}
          </p>
        </div>
        <Link href="/" className="text-sm font-semibold text-[var(--primary)]">
          ← Home
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/shop"
          className={`rounded-full px-3 py-1.5 text-sm ${!category && !onSale ? "bg-[var(--ink)] text-white" : "bg-[var(--surface)]"}`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/shop?category=${c.slug}`}
            className={`rounded-full px-3 py-1.5 text-sm ${
              category === c.slug ? "bg-[var(--ink)] text-white" : "bg-[var(--surface)]"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
