import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { effectiveWeekly, money, parseGallery, weeklyOptionsFor } from "@/lib/money";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { category: true },
  });
  if (!product) notFound();

  const gallery = parseGallery(product.galleryJson);
  const images = gallery.length ? gallery : [product.imageUrl];
  const weekly = effectiveWeekly(product.priceCents, 2000);
  const options = weeklyOptionsFor(product.priceCents);

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-2 sm:px-6">
      <div className="overflow-hidden rounded-3xl bg-[var(--surface-elevated)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[0]} alt={product.name} className="aspect-square w-full object-contain p-8" />
      </div>
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
          {product.brand} · {product.category.name}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold leading-tight">
          {product.name}
        </h1>
        <p className="mt-3 text-[var(--muted)]">
          ★ {product.rating.toFixed(1)} · {product.reviews.toLocaleString()} reviews
        </p>
        <p className="mt-6 text-3xl font-semibold">
          {money(product.priceCents)}
          <span className="ml-2 text-sm font-normal text-[var(--muted)]">incl. GST</span>
        </p>
        <p className="mt-2 text-lg font-semibold text-[var(--primary)]">
          FlexiLaybuy from {money(weekly.weeklyCents)}/wk · ~{weekly.weeks} weeks
        </p>
        <p className="mt-4 text-[var(--muted)]">{product.description}</p>

        <div className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
          <p className="text-sm font-semibold">Choose weekly amount</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {options.slice(0, 6).map((o) => (
              <span
                key={o.weeklyCents}
                className="rounded-full border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-sm"
              >
                {money(o.weeklyCents)}/wk · {o.weeks} wks
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-[var(--muted)]">
            Checkout with Airwallex coming next. No credit check — ships when paid off.
          </p>
          <button
            type="button"
            disabled
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-white opacity-80"
          >
            Start FlexiLaybuy (Airwallex next)
          </button>
        </div>

        <Link href="/shop" className="mt-6 inline-block text-sm font-semibold text-[var(--primary)]">
          ← Back to shop
        </Link>
      </div>
    </div>
  );
}
