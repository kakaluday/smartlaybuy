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
    <div className="page-wrap">
      <p className="page-kicker">Checkout</p>
      <h1>Your Smart Laybuy</h1>
      <p className="page-lead">
        Laybuy: choose a weekly amount and we deliver after 10 prompt weekly payments. Or buy now at the full listed
        price. $15 NZ-wide shipping.
      </p>

      <div className="mt-8">
        <CheckoutClient buyNow={params.buy === "1"} />
      </div>
    </div>
  );
}
