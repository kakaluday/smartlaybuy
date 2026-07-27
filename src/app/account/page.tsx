import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/session";
import { money } from "@/lib/money";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hi, {user.name}</h1>
          <p className="mt-2 text-[var(--muted)]">{user.email}</p>
        </div>
        <LogoutButton />
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Your agreements</h2>
        {user.agreements.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No agreements yet.</p>
        ) : (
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

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Laybuy orders</h2>
        {user.contracts.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            No laybuy orders linked to this account yet.{" "}
            <Link href="/shop" className="font-semibold text-[var(--primary)]">
              Start shopping
            </Link>
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {user.contracts.map((c) => (
              <li
                key={c.orderNumber}
                className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-3"
              >
                <p className="font-semibold">{c.productName}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {c.orderNumber} · {c.status} · Paid {money(c.paidCents)} of {money(c.totalCents)} (
                  {money(c.weeklyCents)}/wk)
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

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
