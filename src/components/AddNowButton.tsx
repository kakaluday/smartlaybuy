"use client";

import { useRouter } from "next/navigation";
import { PressableButton } from "@/components/Pressable";
import { useCart } from "@/components/CartProvider";

type Props = {
  product: {
    slug: string;
    name: string;
    brand: string;
    imageUrl: string;
    priceCents: number;
  };
  className?: string;
  label?: string;
  buyNow?: boolean;
};

export function AddNowButton({ product, className, label = "Laybuy", buyNow = false }: Props) {
  const router = useRouter();
  const { addItem } = useCart();

  return (
    <PressableButton
      type="button"
      onClick={() => {
        addItem({
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          imageUrl: product.imageUrl,
          priceCents: product.priceCents,
        });
        router.push(buyNow ? "/cart?buy=1" : "/cart");
      }}
      className={
        className ??
        "inline-flex h-9 w-full items-center justify-center rounded-full bg-[var(--primary)] px-4 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)]"
      }
    >
      {label}
    </PressableButton>
  );
}
