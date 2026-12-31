import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AddNowButton } from "@/components/AddNowButton";
import { CatalogImage } from "@/components/CatalogImage";
import { WeeklyCalculator } from "@/components/WeeklyCalculator";
import { getProductBySlug } from "@/lib/catalog";
import { clipMeta } from "@/lib/meta";
import { effectiveWeekly, money, parseGallery } from "@/lib/money";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await getProductBySlug(slug);
  if (!resolved) {
    return { title: "Product", description: "This product is not in the Smart Laybuy catalogue." };
  }
  const { product, canonical } = resolved;
  const detail = product.description?.trim() || `${product.name} from ${product.brand}.`;
  const image = product.imageUrl?.trim();
  return {
    title: product.name,
    description: clipMeta(
      `${detail} Laybuy from $20/week, or buy now at the full listed price.`,
    ),
    alternates: { canonical: `/product/${canonical}` },
    openGraph: {
      title: product.name,
      description: clipMeta(detail),
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const resolved = await getProductBySlug(slug);
  if (!resolved) notFound();
  if (resolved.canonical !== slug) permanentRedirect(`/product/${resolved.canonical}`);

  const { product } = resolved;
  const gallery = parseGallery(product.galleryJson);
  const src = [product.imageUrl, ...gallery].map((item) => item.trim()).find(Boolean) ?? "";
  const weekly = effectiveWeekly(product.priceCents, 2000);
  const linkProduct = { ...product, slug: resolved.canonical };

  return (
    <div className="page-wrap product-layout">
      <div className="product-stage media-well">
        <CatalogImage key={src} src={src} alt={product.name} eager className="h-full w-full p-8" />
      </div>
      <div>
        <p className="page-kicker">
          {product.brand} · {product.category.name}
        </p>
        <h1>{product.name}</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          ★ {product.rating.toFixed(1)} · {product.reviews.toLocaleString()} reviews
        </p>

        <div className="price-split">
          <div className="price-option is-laybuy">
            <span>Laybuy from</span>
            <strong>
              {money(weekly.weeklyCents)}
              <span className="ml-1 text-base font-medium tracking-normal text-[var(--muted)]">/ week</span>
            </strong>
            <em>No credit check. Genuine layby.</em>
          </div>
          <div className="price-option">
            <span>Buy now</span>
            <strong>{money(product.priceCents)}</strong>
            <em>Full listed price, incl. GST. $15 NZ shipping.</em>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[var(--muted)]">{product.description}</p>

        <div className="glass-panel mt-8 rounded-[var(--radius)] p-5">
          <p className="text-sm text-[var(--muted)]">
            Laybuy weekly amounts are $20, $40, $50, $60, $80, or $100, chosen at checkout. Buying now is the full listed price.
          </p>
          <div className="mt-5">
            <WeeklyCalculator priceCents={product.priceCents} productSlug={resolved.canonical} productName={product.name} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <AddNowButton
              product={linkProduct}
              label="Start laybuy"
              className="btn btn-primary w-full"
            />
            <AddNowButton
              product={linkProduct}
              buyNow
              label="Buy now"
              className="btn btn-ghost w-full"
            />
          </div>
        </div>

        <ul className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-[var(--muted)]">
          <li className="rounded-full border border-[var(--line)] px-3 py-1">No credit check</li>
          <li className="rounded-full border border-[var(--line)] px-3 py-1">Kiwi-owned 11 years</li>
          <li className="rounded-full border border-[var(--line)] px-3 py-1">$15 NZ shipping</li>
        </ul>

        <Link href="/shop" className="mt-6 inline-block text-sm font-semibold text-[var(--accent)] hover:underline">
          Back to shop
        </Link>
      </div>
    </div>
  );
}
