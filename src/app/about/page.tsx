import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "Smart Laybuy is a Kiwi-owned layby store, operating for 11 years. Phones, tablets, laptops, TVs, audio and homewares, from $20/week or buy now. $15 NZ shipping.",
};

export default function AboutPage() {
  return (
    <div className="page-wrap">
      <p className="page-kicker">Smart Laybuy Limited</p>
      <h1>Kiwi-owned tech, on your terms.</h1>
      <p className="page-lead">
        Smart Laybuy has been helping New Zealanders get phones, tablets, laptops, TVs, audio and homewares for 11
        years. Customer service is based in New Zealand.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <article className="account-card">
          <p className="page-kicker">11 years</p>
          <h2 className="mt-3 text-xl font-semibold tracking-tight">Kiwi-owned</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            A New Zealand company with a local team. Call 09 889 8537. For new orders and onboarding, email{" "}
            <a href="mailto:sales@smartlaybuy.com" className="font-semibold text-[var(--accent)] hover:underline">
              sales@smartlaybuy.com
            </a>
            . For post-sales enquiries, email{" "}
            <a href="mailto:contact@smartlaybuy.com" className="font-semibold text-[var(--accent)] hover:underline">
              contact@smartlaybuy.com
            </a>
            .
          </p>
        </article>
        <article className="account-card">
          <p className="page-kicker">Laybuy</p>
          <h2 className="mt-3 text-xl font-semibold tracking-tight">No credit check</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            This is genuine layby, not buy-now-pay-later. Pay from $20 a week.
          </p>
        </article>
        <article className="account-card">
          <p className="page-kicker">Or buy now</p>
          <h2 className="mt-3 text-xl font-semibold tracking-tight">Full listed price</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Every item can be bought outright. Shipping is a flat $15 anywhere in New Zealand.
          </p>
        </article>
      </div>

      <section className="glass-panel mt-8 rounded-[28px] p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight">What we sell</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          Phones, tablets, laptops, TVs, audio, gaming, appliances, furniture and everyday homewares. Start a laybuy, or
          pay the full price today. The catalogue price does not have interest added for a weekly laybuy.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">
            Browse the shop
          </Link>
          <Link href="/laybuy" className="btn btn-ghost">
            How laybuy works
          </Link>
          <Link href="/contact" className="btn btn-ghost">
            Contact
          </Link>
        </div>
      </section>
    </div>
  );
}
