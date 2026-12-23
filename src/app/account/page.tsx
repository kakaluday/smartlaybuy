import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountProfileForm } from "@/components/AccountProfileForm";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/session";
import { isBuyNowContract } from "@/lib/buy-now";
import { money, weeksFor } from "@/lib/money";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Your account",
  description: "View your Smart Laybuy agreements, payments, and profile.",
};

function statusLabel(status: string, buyNow = false) {
  if (buyNow) {
    switch (status) {
      case "paid_off":
        return "Buy now (paid in full)";
      case "pending_payment":
        return "Awaiting payment";
      default:
        return "Buy now";
    }
  }
  switch (status) {
    case "active":
      return "Active";
    case "paid_off":
      return "Paid off";
    case "pending_payment":
      return "Awaiting first payment";
    default:
      return status.replace(/_/g, " ");
  }
}

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orderApplications = await prisma.laybuyApplication.findMany({
    where: {
      OR: [
        { email: user.email },
        { contract: { userId: user.id } },
        { contract: { customerEmail: user.email } },
      ],
    },
    orderBy: { createdAt: "desc" },
    select: {
      applicationNumber: true,
      createdAt: true,
      customerEmailStatus: true,
      contract: { select: { orderNumber: true } },
    },
  });

  const totalPayments = user.payments.length;
  const totalPaidCents = user.payments.reduce((sum, p) => sum + p.amountCents, 0);
  const activeOrders = user.contracts.filter((c) => c.status === "active" || c.status === "pending_payment");

  return (
    <div className="page-wrap">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hi, {user.name}</h1>
          <p className="mt-2 text-[var(--muted)]">{user.email}</p>
        </div>
        <LogoutButton />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Laybuy orders" value={String(user.contracts.length)} />
        <StatCard label="Payments made" value={String(totalPayments)} />
        <StatCard label="Total paid" value={money(totalPaidCents)} />
      </div>

      <div className="mt-10">
        <AccountProfileForm profile={user} />
      </div>

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight">Your laybuy items</h2>
          <Link
            href="/shop"
            className="inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-4 text-sm font-semibold text-white"
          >
            Add another item
          </Link>
        </div>

        {user.contracts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] px-5 py-8 text-center">
            <p className="text-sm text-[var(--muted)]">
              No laybuy orders yet. Browse the shop, add items to your cart, and start a laybuy from $20/week.
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-flex h-11 items-center rounded-full border border-[var(--ink)] px-5 text-sm font-semibold"
            >
              Shop now
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-4">
            {user.contracts.map((c) => {
              const buyNow = isBuyNowContract(c);
              const paymentsMade = c.payments.length;
              const totalWeeks = weeksFor(c.totalCents, c.weeklyCents);
              const progress = c.totalCents > 0 ? Math.round((c.paidCents / c.totalCents) * 100) : 0;
              const remainingCents = Math.max(0, c.totalCents - c.paidCents);

              return (
                <li
                  key={c.orderNumber}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[var(--ink)]">{c.productName}</p>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {c.orderNumber} · {statusLabel(c.status, buyNow)}
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {buyNow
                        ? c.status === "paid_off"
                          ? "Buy now (paid in full)"
                          : "Buy now"
                        : `${paymentsMade} of ${totalWeeks} payments`}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-sm">
                      <span>
                        Paid {money(c.paidCents)} of {money(c.totalCents)}
                      </span>
                      <span className="font-semibold">{progress}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface)]">
                      <div
                        className="h-full rounded-full bg-[var(--primary)] transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                      {buyNow
                        ? remainingCents > 0
                          ? `Buy now · ${money(remainingCents)} remaining`
                          : "Buy now (paid in full)"
                        : `${money(c.weeklyCents)}/week · ${remainingCents > 0 ? `${money(remainingCents)} remaining` : "Fully paid"}`}
                      {!buyNow && c.nextChargeAt && c.status === "active"
                        ? ` · Next charge ${c.nextChargeAt.toLocaleDateString("en-NZ")}`
                        : null}
                    </p>
                  </div>

                  {c.payments.length > 0 ? (
                    <details className="mt-4">
                      <summary className="cursor-pointer text-sm font-semibold text-[var(--accent)]">
                        Payment history
                      </summary>
                      <ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">
                        {c.payments.map((p) => (
                          <li key={p.id}>
                            {p.createdAt.toLocaleDateString("en-NZ")} · {money(p.amountCents)}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}

                  {c.status !== "paid_off" && !buyNow ? (
                    <div className="mt-4">
                      <Link
                        href="/shop"
                        className="text-sm font-semibold text-[var(--accent)] hover:underline"
                      >
                        Add another item to laybuy →
                      </Link>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Your agreements</h2>
        {orderApplications.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {orderApplications.map((a) => (
              <li key={a.applicationNumber}>
                <Link
                  href={`/account/agreement/order/${a.contract.orderNumber}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-3 transition hover:border-[var(--primary)]"
                >
                  <span className="font-semibold">
                    {a.applicationNumber} · {a.contract.orderNumber}
                  </span>
                  <span className="text-sm text-[var(--muted)]">{a.customerEmailStatus}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {user.agreements.length === 0 && orderApplications.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No agreements yet.</p>
        ) : user.agreements.length === 0 ? null : (
          <ul className="mt-4 space-y-3">
            {user.agreements.map((a) => (
              <li key={a.agreementNumber}>
                <Link
                  href={`/account/agreement/${a.agreementNumber}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-3 transition hover:border-[var(--primary)]"
                >
                  <span className="font-semibold">{a.agreementNumber}</span>
                  <span className="text-sm text-[var(--muted)]">{a.emailStatus}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {activeOrders.length > 0 ? (
        <p className="mt-8 text-sm text-[var(--muted)]">
          Each laybuy is a separate order. To add more products, shop and checkout again — your saved card will be
          used for weekly payments on each active laybuy.
        </p>
      ) : null}

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-semibold text-white"
        >
          Shop now
        </Link>
        <Link
          href="/legal/smartlaybuy-agreement"
          className="inline-flex h-11 items-center rounded-full border border-[var(--ink)] px-5 text-sm font-semibold"
        >
          Agreement template
        </Link>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-4">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight">{value}</p>
    </div>
  );
}
