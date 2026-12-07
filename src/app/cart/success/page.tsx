import type { Metadata } from "next";
import Link from "next/link";
import { syncPaymentIntentById } from "@/lib/billing";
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

  const active = contract?.status === "active" || contract?.status === "paid_off";

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">Payment</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
        {active ? "You’re on Smart Laybuy" : "Thanks — you’re set up"}
      </h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {active
          ? "Your first weekly payment is confirmed. We’ll automatically charge the same amount each week until the plan is paid."
          : "If your Airwallex payment succeeded, your first weekly instalment is processing and your card is authorised for recurring weekly charges until the plan is paid."}
      </p>

      {contract ? (
        <div className="mt-6 rounded-[var(--radius)] border border-[var(--line)] bg-white p-5 text-sm">
          <p>
            <span className="text-[var(--muted)]">Order</span>{" "}
            <strong className="font-mono">{contract.orderNumber}</strong>
          </p>
          <p className="mt-2">{contract.productName}</p>
          <p className="mt-2">
            {money(contract.weeklyCents)}/wk · Paid {money(contract.paidCents)} of {money(contract.totalCents)}
          </p>
          <p className="mt-2 capitalize text-[var(--muted)]">Status: {contract.status.replaceAll("_", " ")}</p>
          {contract.nextChargeAt ? (
            <p className="mt-1 text-[var(--muted)]">
              Next charge: {contract.nextChargeAt.toLocaleDateString("en-NZ", { dateStyle: "medium" })}
            </p>
          ) : null}
          <p className="mt-2 text-[var(--muted)]">{contract.customerEmail}</p>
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
          className="inline-flex h-11 items-center rounded-full border border-[var(--line)] px-5 text-sm font-bold hover:border-[var(--primary)] hover:text-[var(--primary)]"
        >
          FAQ
        </Link>
      </div>
    </div>
  );
}
