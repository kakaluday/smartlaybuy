import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AddNowButton } from "@/components/AddNowButton";
import { CatalogImage } from "@/components/CatalogImage";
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
      `${detail} Laybuy from $20/week, delivered after 10 prompt weekly payments, or buy now at the full listed price.`,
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
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-2 sm:px-6">
      <div className="aspect-square overflow-hidden rounded-[var(--radius)] border border-[var(--line)] bg-[var(--surface)]">
        <CatalogImage src={src} alt={product.name} eager className="h-full w-full p-8" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
          {product.brand} · {product.category.name}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          ★ {product.rating.toFixed(1)} · {product.reviews.toLocaleString()} reviews
        </p>

        <div className="mt-6">
          <p className="text-4xl font-extrabold text-[var(--primary)]">{money(weekly.weeklyCents)}</p>
          <p className="mt-1 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">per week on laybuy</p>
          <p className="mt-2 text-sm text-[var(--ink)]">Delivered after 10 prompt weekly payments.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Or buy now for <strong className="text-[var(--ink)]">{money(product.priceCents)}</strong> incl. GST. NZ-wide
            shipping.
          </p>
        </div>

        <p className="mt-5 text-sm text-[var(--muted)]">{product.description}</p>

        <div className="mt-8 rounded-[var(--radius)] border border-[var(--line)] bg-[var(--surface)] p-5">
          <p className="text-sm text-[var(--muted)]">
            Laybuy weekly amounts are $20, $50, $80 or $100, chosen at checkout. Buying now is the full listed price.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <AddNowButton
              product={linkProduct}
              label="Laybuy"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)]"
            />
            <AddNowButton
              product={linkProduct}
              buyNow
              label="Buy now"
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[var(--ink)] bg-white px-6 text-sm font-bold uppercase tracking-wide text-[var(--ink)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            />
          </div>
        </div>

        <Link href="/shop" className="mt-6 inline-block text-sm font-bold text-[var(--primary)] hover:underline">
          ← Back to shop
        </Link>
      </div>
    </div>
  );
}
