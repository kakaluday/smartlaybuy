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
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(17,17,17,0.08)] motion-reduce:transition-none motion-reduce:hover:transform-none">
      <Link href={`/product/${slug}`} className="relative block aspect-square bg-[#f4f4f2]">
        <CatalogImage
          src={product.imageUrl}
          alt={product.name}
          eager={eagerImage}
          className="h-full w-full p-5 transition duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:transform-none"
        />
        {product.onSale ? (
          <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--primary)] shadow-sm">
            Sale
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <Link
          href={`/product/${slug}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[var(--ink)] hover:text-[var(--primary)]"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-1">
          <p className="text-xl font-extrabold leading-none tracking-tight text-[var(--ink)]">
            {money(weekly.weeklyCents)}
            <span className="ml-1 text-xs font-semibold text-[var(--muted)]">/ week</span>
          </p>
          <p className="mt-1.5 text-xs text-[var(--muted)]">Buy now {money(product.priceCents)}</p>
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
            className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[var(--line)] bg-white px-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--ink)]"
          />
        </div>
      </div>
    </article>
  );
}
