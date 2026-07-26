import Link from "next/link";
import { notFound } from "next/navigation";
import { AddNowButton } from "@/components/AddNowButton";
import { prisma } from "@/lib/db";
import { effectiveWeekly, money, parseGallery } from "@/lib/money";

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

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-2 sm:px-6">
      <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--line)] bg-[var(--surface)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[0]} alt={product.name} className="aspect-square w-full object-contain p-8" />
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
          <p className="mt-1 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">per week</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Total {money(product.priceCents)} incl. GST</p>
        </div>

        <p className="mt-5 text-sm text-[var(--muted)]">{product.description}</p>

        <div className="mt-8 rounded-[var(--radius)] border border-[var(--line)] bg-[var(--surface)] p-5">
          <p className="text-sm text-[var(--muted)]">
            Choose your weekly amount at checkout — $20, $50, $80 or $100.
          </p>
          <div className="mt-4">
            <AddNowButton
              product={product}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)]"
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
