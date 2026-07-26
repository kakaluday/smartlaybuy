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
    orderBy: [{ bestSeller: "desc" }, { priceCents: "desc" }, { name: "asc" }],
    take: 200,
    include: { category: true },
  });

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Quick Shop</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {products.length} products{q ? ` for “${q}”` : ""}
            {category ? ` in ${category}` : ""}
          </p>
        </div>
        <Link href="/" className="text-sm font-bold text-[var(--primary)] hover:underline">
          ← Home
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/shop"
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
            !category && !onSale
              ? "bg-[var(--primary)] text-white"
              : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[#eeeef2]"
          }`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/shop?category=${c.slug}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              category === c.slug
                ? "bg-[var(--primary)] text-white"
                : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[#eeeef2]"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
