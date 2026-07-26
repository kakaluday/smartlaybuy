import Link from "next/link";
import { HeroSlideshow, type HeroSlide } from "@/components/HeroSlideshow";
import { ProductCard } from "@/components/ProductCard";
import {
  getCategories,
  getFeaturedProducts,
  getProductsByCategory,
  getSaleProducts,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER = [
  "phones",
  "tvs",
  "laptops",
  "audio",
  "gaming",
  "appliances",
  "furniture",
  "smart-watches",
];

export default async function HomePage() {
  const [featured, tvs, phones, laptops, gaming, deals, categories] = await Promise.all([
    getFeaturedProducts(8),
    getProductsByCategory("tvs", 5),
    getProductsByCategory("phones", 5),
    getProductsByCategory("laptops", 5),
    getProductsByCategory("gaming", 3),
    getSaleProducts(5),
    getCategories(),
  ]);

  const categoryTiles = await Promise.all(
    CATEGORY_ORDER.map(async (slug) => {
      const cat = categories.find((c) => c.slug === slug);
      if (!cat) return null;
      const sample = await getProductsByCategory(slug, 1);
      return {
        ...cat,
        imageUrl: sample[0]?.imageUrl ?? "",
      };
    }),
  ).then((rows) => rows.filter(Boolean) as Array<(typeof categories)[number] & { imageUrl: string }>);

  const tv =
    tvs.find((p) => /lg|samsung/i.test(`${p.brand} ${p.name}`) && p.imageUrl) ??
    tvs.find((p) => p.imageUrl) ??
    tvs[0];
  const phone =
    phones.find((p) => /apple|iphone|oppo|samsung|xiaomi/i.test(`${p.brand} ${p.name}`) && p.imageUrl) ??
    phones.find((p) => p.imageUrl) ??
    phones[0];
  const other =
    gaming.find((p) => /ps5|playstation|xbox|nintendo|switch/i.test(`${p.brand} ${p.name}`) && p.imageUrl) ??
    gaming.find((p) => p.imageUrl) ??
    laptops.find((p) => p.imageUrl) ??
    featured.find((p) => p.imageUrl);

  const heroSlides: HeroSlide[] = [
    tv
      ? {
          id: "tv",
          eyebrow: "TVs",
          title: "Big screens,",
          titleAccent: "small payments",
          subtitle: "From $20 a week. Ships when paid.",
          imageUrl: tv.imageUrl,
          ctaHref: `/shop?category=tvs`,
          ctaLabel: "Shop TVs",
          tone: "sky",
        }
      : null,
    phone
      ? {
          id: "phone",
          eyebrow: "Phones",
          title: "Latest",
          titleAccent: "phones",
          subtitle: "No credit check. Pay weekly.",
          imageUrl: phone.imageUrl,
          ctaHref: `/shop?category=phones`,
          ctaLabel: "Shop phones",
          tone: "navy",
        }
      : null,
    other
      ? {
          id: "other",
          eyebrow: other.category?.slug === "gaming" ? "Gaming" : "Gadgets",
          title: "Pay it off,",
          titleAccent: "then take it home",
          subtitle: "Smartlaybuy from $20/wk.",
          imageUrl: other.imageUrl,
          ctaHref: other.category?.slug ? `/shop?category=${other.category.slug}` : "/shop",
          ctaLabel: "Shop now",
          tone: "orange",
        }
      : null,
  ].filter(Boolean) as HeroSlide[];

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-4 pt-5 sm:px-6">
        <HeroSlideshow slides={heroSlides} />
      </div>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Shop by category</h2>
          <Link href="/shop" className="text-sm font-bold text-[var(--primary)] hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categoryTiles.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group overflow-hidden rounded-[var(--radius)] border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--primary)]"
            >
              <div className="aspect-square bg-white p-3">
                {cat.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cat.imageUrl}
                    alt=""
                    className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                    {cat.name}
                  </div>
                )}
              </div>
              <p className="truncate px-2 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                {cat.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <ProductRail title="Big-screen TVs" href="/shop?category=tvs" products={tvs} />
      <ProductRail title="Latest phones" href="/shop?category=phones" products={phones} />
      <ProductRail title="Laptops" href="/shop?category=laptops" products={laptops} />
      <ProductRail title="Today's best deals" href="/shop?onSale=1" products={deals.length ? deals : featured} />
      <ProductRail title="Best sellers" href="/shop" products={featured} />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="overflow-hidden rounded-[var(--radius)] bg-[var(--navy)] px-6 py-10 text-white sm:px-10">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Why Smartlaybuy</h2>
          <p className="mt-2 max-w-xl text-sm text-white/80">
            Genuine layby — not BNPL credit. Pay weekly, no credit check, ships when paid.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              ["From $20 / week", "Choose a weekly amount that fits — no interest, no hidden fees."],
              ["No credit check", "You pay for the item only. Simple layby for NZ shoppers."],
              ["Ships when paid", "We hold the goods until your final payment clears."],
            ].map(([title, body]) => (
              <div key={title} className="rounded-[var(--radius)] bg-white/10 p-5">
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm text-white/75">{body}</p>
              </div>
            ))}
          </div>
          <Link
            href="/signup"
            className="mt-8 inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide hover:bg-[var(--primary-hover)]"
          >
            Join now
          </Link>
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
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        <Link href={href} className="text-sm font-bold text-[var(--primary)] hover:underline">
          View all →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
