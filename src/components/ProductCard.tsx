import Link from "next/link";
import { money, effectiveWeekly } from "@/lib/money";

type ProductCardProps = {
  product: {
    slug: string;
    name: string;
    brand: string;
    imageUrl: string;
    priceCents: number;
    oldPriceCents: number | null;
    rating: number;
    reviews: number;
    onSale: boolean;
  };
};

export function ProductCard({ product }: ProductCardProps) {
  const weekly = effectiveWeekly(product.priceCents, 2000);

  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-square overflow-hidden rounded-2xl bg-[var(--surface-elevated)]"
      >
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">No image</div>
        )}
        {product.onSale ? (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--sale)] px-2.5 py-1 text-xs font-semibold text-white">
            Sale
          </span>
        ) : null}
      </Link>
      <div className="mt-3 flex flex-1 flex-col gap-1">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
          {product.brand}
        </p>
        <Link href={`/product/${product.slug}`} className="line-clamp-2 font-medium leading-snug text-[var(--ink)]">
          {product.name}
        </Link>
        <p className="text-sm text-[var(--muted)]">
          ★ {product.rating.toFixed(1)} · {product.reviews.toLocaleString()} reviews
        </p>
        <div className="mt-auto pt-2">
          <p className="text-lg font-semibold text-[var(--ink)]">
            {money(product.priceCents)}
            <span className="ml-1 text-xs font-normal text-[var(--muted)]">incl. GST</span>
          </p>
          {product.oldPriceCents ? (
            <p className="text-sm text-[var(--muted)] line-through">
              {money(product.oldPriceCents)}
            </p>
          ) : null}
          <p className="mt-1 text-sm font-semibold text-[var(--primary)]">
            Laybuy from {money(weekly.weeklyCents)}/wk
          </p>
        </div>
        <Link
          href={`/product/${product.slug}`}
          className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--paper)] transition hover:bg-[var(--primary)]"
        >
          View deal
        </Link>
      </div>
    </article>
  );
}
