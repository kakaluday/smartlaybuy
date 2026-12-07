import Link from "next/link";
import { AddNowButton } from "@/components/AddNowButton";
import { CatalogImage } from "@/components/CatalogImage";
import { effectiveWeekly, money } from "@/lib/money";
import { canonicalStoredSlug } from "@/lib/slug";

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
  eagerImage?: boolean;
};

export function ProductCard({ product, eagerImage = false }: ProductCardProps) {
  const weekly = effectiveWeekly(product.priceCents, 2000);
  const slug = canonicalStoredSlug(product.brand, product.slug);
  const linked = { ...product, slug };

  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius)] border border-[var(--line)] bg-white">
      <Link href={`/product/${slug}`} className="relative aspect-square bg-[var(--surface)]">
        <CatalogImage src={product.imageUrl} alt={product.name} eager={eagerImage} className="h-full w-full p-4 transition duration-300 group-hover:scale-[1.03]"/>
        {product.onSale ? (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--primary)] px-2.5 py-1 text-[11px] font-bold uppercase text-white">
            Sale
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <Link
          href={`/product/${slug}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[var(--ink)] hover:text-[var(--primary)]"
        >
          {product.name}
        </Link>

        <div className="mt-2">
          <p className="text-2xl font-extrabold leading-none text-[var(--primary)]">
            {money(weekly.weeklyCents)}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">per week</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Buy now {money(product.priceCents)}</p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <AddNowButton product={linked} label="Laybuy" />
          <AddNowButton
            product={linked}
            buyNow
            label="Buy now"
            className="inline-flex h-9 w-full items-center justify-center rounded-full border border-[var(--line)] bg-white px-2 text-xs font-bold uppercase tracking-wide text-[var(--ink)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
          />
        </div>
      </div>
    </article>
  );
}
