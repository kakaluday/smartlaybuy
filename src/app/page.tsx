import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import {
  getCategories,
  getFeaturedProducts,
  getProductsByCategory,
  getSaleProducts,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, tvs, phones, laptops, deals, categories] = await Promise.all([
    getFeaturedProducts(8),
    getProductsByCategory("tvs", 5),
    getProductsByCategory("phones", 5),
    getProductsByCategory("laptops", 5),
    getSaleProducts(5),
    getCategories(),
  ]);

  const popular = categories
    .filter((c) =>
      ["phones", "laptops", "audio", "gaming", "smart-watches", "appliances", "furniture", "e-scooters"].includes(
        c.slug,
      ),
    )
    .slice(0, 8);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div
          className="absolute inset-0 animate-fade bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(105deg, rgba(243,239,230,0.96) 0%, rgba(243,239,230,0.78) 42%, rgba(243,239,230,0.25) 100%), url('https://static.wixstatic.com/media/ec993a_52f6d54de1d2410c8dcfabd05a4bf065~mv2.jpg')",
          }}
        />
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center px-4 py-16 sm:px-6">
          <p className="animate-rise text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">
            NZ&apos;s gadget laybuy store
          </p>
          <h1 className="animate-rise mt-3 max-w-2xl font-[family-name:var(--font-display)] text-5xl font-semibold leading-[1.05] tracking-tight text-[var(--ink)] sm:text-6xl">
            Smart <span className="text-[var(--primary)]">Laybuy</span>
            <br />
            your favourite gadgets
          </h1>
          <p className="animate-rise mt-5 max-w-xl text-lg text-[var(--muted)]" style={{ animationDelay: "80ms" }}>
            From $20 a week. No credit check. Pay it off, then take it home — powered by Airwallex.
          </p>
          <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "140ms" }}>
            <Link
              href="/shop"
              className="inline-flex h-12 items-center rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Start shopping
            </Link>
            <Link
              href="/laybuy"
              className="inline-flex h-12 items-center rounded-full border border-[var(--ink)] bg-transparent px-6 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)]"
            >
              How FlexiLaybuy works
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold">Popular categories</h2>
          <Link href="/shop" className="text-sm font-semibold text-[var(--primary)]">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {popular.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-5 text-center transition hover:-translate-y-0.5 hover:border-[var(--primary)]"
            >
              <p className="text-sm font-semibold">{cat.name}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">{cat._count.products} items</p>
            </Link>
          ))}
        </div>
      </section>

      <ProductRail title="Big-screen TVs" href="/shop?category=tvs" products={tvs} />
      <ProductRail title="Latest phones" href="/shop?category=phones" products={phones} />
      <ProductRail title="Laptops" href="/shop?category=laptops" products={laptops} />
      <ProductRail title="Today's best deals" href="/shop?onSale=1" products={deals.length ? deals : featured} />
      <ProductRail title="Best sellers" href="/shop" products={featured} />

      <section className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold">Why FlexiLaybuy</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {[
              ["From $20 / week", "Choose a weekly amount that fits — no interest, no hidden fees."],
              ["No credit check", "Genuine layby, not BNPL credit. You pay for the item only."],
              ["Ships when paid", "We hold the goods until your final payment clears."],
            ].map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-[var(--muted)]">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function ProductRail({
  title,
  href,
  products,
}: {
  title: string;
  href: string;
  products: Awaited<ReturnType<typeof getFeaturedProducts>>;
}) {
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-[var(--primary)]">
          View all →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
