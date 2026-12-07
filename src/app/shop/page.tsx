import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { getCategories, searchProducts } from "@/lib/catalog";
import { clipMeta } from "@/lib/meta";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  q?: string;
  category?: string;
  onSale?: string;
  bestSeller?: string;
  sort?: string;
}>;

function titleCase(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const q = params.q?.trim();
  const category = params.category;
  const onSale = params.onSale === "1";
  const bestSeller = params.bestSeller === "1";
  const newest = params.sort === "newest";

  let title = "Shop";
  let description = "Shop phones, TVs, laptops and more. Laybuy from $20/week, or buy now at the full listed price.";
  if (q) {
    title = `Search: ${q}`;
    description = `Search results for “${q}” at Smart Laybuy.`;
  } else if (newest) {
    title = "What's new";
    description = "The latest products added to Smart Laybuy. Laybuy from $20/week or buy now at the full listed price.";
  } else if (bestSeller) {
    title = "Best sellers";
    description = "Best selling products at Smart Laybuy. Laybuy from $20/week or buy now at the full listed price.";
  } else if (onSale) {
    title = "On sale";
    description = "Sale products at Smart Laybuy. Laybuy from $20/week or buy now at the full listed price.";
  } else if (category) {
    const categories = await getCategories();
    const match = categories.find((item) => item.slug === category);
    const name = match?.name || titleCase(category);
    title = name;
    description = `Shop ${name} at Smart Laybuy. Laybuy from $20/week, delivered after 10 prompt weekly payments, or buy now.`;
  }

  return { title, description: clipMeta(description) };
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = params.q?.trim();
  const category = params.category;
  const onSale = params.onSale === "1";
  const bestSeller = params.bestSeller === "1";
  const newest = params.sort === "newest";

  const [products, categories] = await Promise.all([
    searchProducts({ q, category, onSale, bestSeller, sort: newest ? "newest" : undefined }),
    getCategories(),
  ]);

  const categoryName = categories.find((item) => item.slug === category)?.name;
  const heading = q
    ? `Search`
    : newest
      ? "What's new"
      : bestSeller
        ? "Best sellers"
        : onSale
          ? "On sale"
          : categoryName
            ? categoryName
            : "Quick Shop";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{heading}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {products.length} products{q ? ` for “${q}”` : ""}
            {categoryName ? ` in ${categoryName}` : ""}
          </p>
        </div>
        <Link href="/" className="text-sm font-bold text-[var(--primary)] hover:underline">
          ← Home
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <FilterLink href="/shop" active={!category && !onSale && !bestSeller && !newest}>
          All
        </FilterLink>
        <FilterLink href="/shop?sort=newest" active={newest}>
          What&apos;s new
        </FilterLink>
        <FilterLink href="/shop?bestSeller=1" active={bestSeller}>
          Best sellers
        </FilterLink>
        <FilterLink href="/shop?onSale=1" active={onSale}>
          On sale
        </FilterLink>
        {categories.map((c) => (
          <FilterLink key={c.id} href={`/shop?category=${c.slug}`} active={category === c.slug}>
            {c.name}
          </FilterLink>
        ))}
      </div>

      {products.length ? (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p, index) => (
            <ProductCard key={p.id} product={p} eagerImage={index < 8} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-sm text-[var(--muted)]">No products match this view yet.</p>
      )}
    </div>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
        active ? "bg-[var(--primary)] text-white" : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[#eeeef2]"
      }`}
    >
      {children}
    </Link>
  );
}
