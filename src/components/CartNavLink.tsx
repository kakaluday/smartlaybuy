"use client";

import Link from "next/link";
import { AnimatedInteger } from "@/components/AnimatedNumber";
import { useCart } from "@/components/CartProvider";

export function CartNavLink() {
  const { count, ready } = useCart();

  return (
    <Link
      href="/cart"
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--primary)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--primary-hover)] active:scale-[0.97]"
    >
      Cart
      {ready && count > 0 ? (
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
          <AnimatedInteger value={count} />
        </span>
      ) : null}
    </Link>
  );
}
