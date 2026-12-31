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
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[rgba(255,255,255,0.035)] transition-[transform,border-color,box-shadow] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[rgba(106,231,255,0.4)] hover:shadow-[0_18px_40px_rgba(0,0,0,0.28)] motion-reduce:transition-none motion-reduce:hover:transform-none">
      <Link href={`/product/${slug}`} className="media-well relative block aspect-square">
        <CatalogImage
          key={product.imageUrl}
          src={product.imageUrl}
          alt={product.name}
          eager={eagerImage}
          className="h-full w-full p-5 transition duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:transform-none"
        />
        {product.onSale ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#10131c] px-2.5 py-1 text-[11px] font-bold text-[var(--accent)]">
            Sale
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)]">{product.brand}</p>
        <Link
          href={`/product/${slug}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[var(--ink)] hover:text-[var(--accent)]"
        >
          {product.name}
        </Link>

        <div className="mt-auto grid gap-2 pt-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">Laybuy from</p>
            <p className="text-xl font-semibold leading-none tracking-tight text-[var(--ink)]">
              {money(weekly.weeklyCents)}
              <span className="ml-1 text-xs font-medium text-[var(--muted)]">/ week</span>
            </p>
          </div>
          <p className="text-xs text-[var(--muted)]">
            Buy now <span className="font-semibold text-[var(--ink)]">{money(product.priceCents)}</span>
          </p>
        </div>

        <div className="mt-3 grid gap-2">
          <AddNowButton
            product={linked}
            label="Laybuy"
            className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[var(--primary)] px-3 text-sm font-semibold text-white transition hover:bg-[var(--primary-hover)]"
          />
          <AddNowButton
            product={linked}
            buyNow
            label="Buy now"
            className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[var(--line)] bg-transparent px-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          />
        </div>
      </div>
    </article>
  );
}
