"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";

export function CartNavLink() {
  const { count, ready } = useCart();

  return (
    <Link
      href="/cart"
      className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--primary)] px-2.5 text-[10px] font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)]"
    >
      Cart
      {ready && count > 0 ? (
        <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px]">{count}</span>
      ) : null}
    </Link>
  );
}
