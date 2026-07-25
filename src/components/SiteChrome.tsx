import Link from "next/link";

const NAV = [
  { href: "/shop", label: "Shop All" },
  { href: "/shop?category=phones", label: "Phones" },
  { href: "/shop?category=tvs", label: "TVs" },
  { href: "/shop?category=laptops", label: "Laptops" },
  { href: "/shop?category=audio", label: "Audio" },
  { href: "/shop?category=gaming", label: "Gaming" },
  { href: "/laybuy", label: "FlexiLaybuy", accent: true },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--ink)]">
          Smart Laybuy
        </Link>
        <form action="/shop" className="order-3 flex w-full flex-1 basis-full items-center gap-2 sm:order-none sm:basis-auto sm:px-4">
          <input
            type="search"
            name="q"
            placeholder="Search gadgets, brands…"
            className="h-10 w-full rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 text-sm outline-none ring-[var(--primary)] focus:ring-2"
          />
          <button
            type="submit"
            className="h-10 shrink-0 rounded-full bg-[var(--primary)] px-4 text-sm font-semibold text-white"
          >
            Search
          </button>
        </form>
        <nav className="ml-auto flex items-center gap-3 text-sm font-medium text-[var(--ink)]">
          <Link href="/account" className="hover:text-[var(--primary)]">
            Account
          </Link>
          <Link
            href="/cart"
            className="rounded-full bg-[var(--ink)] px-3 py-1.5 text-[var(--paper)] hover:bg-[var(--primary)]"
          >
            Cart
          </Link>
        </nav>
      </div>
      <div className="border-t border-[var(--line)]">
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 py-2 text-sm sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 transition hover:bg-[var(--surface)] ${
                item.accent ? "font-semibold text-[var(--primary)]" : "text-[var(--ink)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--ink)] text-[var(--paper)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">Smart Laybuy</p>
          <p className="mt-2 text-sm text-white/70">
            NZ gadget layby — from $20/week, no credit check, ships when paid.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Help</p>
          <ul className="mt-2 space-y-1 text-white/70">
            <li>
              <Link href="/laybuy" className="hover:text-white">
                How FlexiLaybuy works
              </Link>
            </li>
            <li>
              <Link href="/help" className="hover:text-white">
                FAQ & contact
              </Link>
            </li>
            <li>
              <a href="tel:098898537" className="hover:text-white">
                09 889 8537
              </a>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Payments</p>
          <p className="mt-2 text-white/70">
            Secure checkout powered by Airwallex. No Stripe. Pay only for the item.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function AnnouncementBar() {
  return (
    <div className="bg-[var(--primary)] px-4 py-2 text-center text-xs font-semibold tracking-wide text-white sm:text-sm">
      As little as $20/wk · No credit check · Monitor your account · Pay only for the item
    </div>
  );
}
