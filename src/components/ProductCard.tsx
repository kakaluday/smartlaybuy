import Link from "next/link";
import { AddNowButton } from "@/components/AddNowButton";
import { effectiveWeekly, money } from "@/lib/money";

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
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius)] border border-[var(--line)] bg-white">
      <Link href={`/product/${product.slug}`} className="relative aspect-square bg-[var(--surface)]">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">No image</div>
        )}
        {product.onSale ? (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--primary)] px-2.5 py-1 text-[11px] font-bold uppercase text-white">
            Sale
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[var(--ink)] hover:text-[var(--primary)]"
        >
          {product.name}
        </Link>

        <div className="mt-2">
          <p className="text-2xl font-extrabold leading-none text-[var(--primary)]">
            {money(weekly.weeklyCents)}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">per week</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Total {money(product.priceCents)}</p>
        </div>

        <div className="mt-3">
          <AddNowButton product={product} />
        </div>
      </div>
    </article>
  );
}
