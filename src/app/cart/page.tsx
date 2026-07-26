import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">Checkout</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Your Smart Laybuy</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
        Choose your weekly amount and start a recurring Airwallex plan — first instalment today, then weekly until paid.
      </p>

      <div className="mt-8">
        <CheckoutClient />
      </div>
    </div>
  );
}
