import type { Metadata } from "next";
import Link from "next/link";
import { syncPaymentIntentById } from "@/lib/billing";
import { isBuyNowContract } from "@/lib/buy-now";
import { prisma } from "@/lib/db";
import { money } from "@/lib/money";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order received",
  description: "Your Smart Laybuy payment was received. We’ll email your agreement and delivery details.",
};

type SearchParams = Promise<{ order?: string }>;

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  const { order } = await searchParams;

  if (order) {
    const pending = await prisma.payment.findFirst({
      where: {
        contract: { orderNumber: order },
        status: "pending",
        airwallexPaymentIntentId: { not: null },
      },
      orderBy: { createdAt: "desc" },
    });
    if (pending?.airwallexPaymentIntentId) {
      try {
        await syncPaymentIntentById(pending.airwallexPaymentIntentId);
      } catch {
        /* webhook may still catch it */
      }
    }
  }

  const contract = order
    ? await prisma.laybuyContract.findUnique({ where: { orderNumber: order } })
    : null;

  const paid = contract?.status === "active" || contract?.status === "paid_off";
  const buyNow = contract ? isBuyNowContract(contract) : false;

  return (
    <div className="page-wrap max-w-xl">
      <p className="page-kicker">Payment</p>
      <h1>
        {buyNow
          ? paid
            ? "Order confirmed"
            : "Thanks — payment processing"
          : paid
            ? "You’re on Smart Laybuy"
            : "Thanks — you’re set up"}
      </h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {buyNow
          ? paid
            ? "Your full one-time payment is confirmed. This Buy Now order is paid in full."
            : "If your Airwallex payment succeeded, your full Buy Now payment is processing. This is a one-time purchase, not a weekly laybuy."
          : paid
            ? "Your first weekly payment is confirmed. We’ll automatically charge the same amount each week until the plan is paid."
            : "If your Airwallex payment succeeded, your first weekly instalment is processing and your card is authorised for recurring weekly charges until the plan is paid."}
      </p>

      {contract ? (
        <div className="glass-panel mt-6 rounded-[var(--radius)] p-5 text-sm">
          <p>
            <span className="text-[var(--muted)]">Order</span>{" "}
            <strong className="font-mono">{contract.orderNumber}</strong>
          </p>
          <p className="mt-2">{contract.productName}</p>
          <p className="mt-2">
            {buyNow
              ? `Buy now · Paid ${money(contract.paidCents)} of ${money(contract.totalCents)}`
              : `${money(contract.weeklyCents)}/wk · Paid ${money(contract.paidCents)} of ${money(contract.totalCents)}`}
          </p>
          <p className="mt-2 capitalize text-[var(--muted)]">
            Status: {buyNow && contract.status === "paid_off" ? "paid in full" : contract.status.replaceAll("_", " ")}
          </p>
          {!buyNow && contract.nextChargeAt ? (
            <p className="mt-1 text-[var(--muted)]">
              Next charge: {contract.nextChargeAt.toLocaleDateString("en-NZ", { dateStyle: "medium" })}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)]"
        >
          Continue shopping
        </Link>
        <Link
          href="/help"
          className="inline-flex h-11 items-center rounded-full border border-[var(--line)] px-5 text-sm font-bold hover:border-[var(--primary)] hover:text-[var(--accent)]"
        >
          FAQ
        </Link>
      </div>
    </div>
  );
}
