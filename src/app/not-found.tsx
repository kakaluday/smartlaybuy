import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page is not on Smart Laybuy. Browse the shop or head home.",
};

export default function NotFound() {
  return (
    <div className="page-wrap">
      <p className="page-kicker">404</p>
      <h1>This page is not in the catalogue.</h1>
      <p className="page-lead">The link may be out of date. The shop, your cart, and your account are still right here.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">
          Home
        </Link>
        <Link href="/shop" className="btn btn-ghost">
          Shop
        </Link>
        <Link href="/help" className="btn btn-ghost">
          FAQ
        </Link>
      </div>
    </div>
  );
}
