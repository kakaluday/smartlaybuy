import type { Metadata } from "next";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cart",
  description:
    "Laybuy from $20/week — we deliver after 10 prompt weekly payments — or buy now at the full listed price. NZ-wide shipping.",
};

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ buy?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">Checkout</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Your Smart Laybuy</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
        Laybuy: choose a weekly amount and we deliver after 10 prompt weekly payments. Or buy now at the full listed
        price. NZ-wide shipping.
      </p>

      <div className="mt-8">
        <CheckoutClient buyNow={params.buy === "1"} />
      </div>
    </div>
  );
}
