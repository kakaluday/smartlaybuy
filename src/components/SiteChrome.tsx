import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { CartNavLink } from "@/components/CartNavLink";

const NAV = [
  { href: "/shop", label: "Shop all" },
  { href: "/laybuy", label: "How it works" },
  { href: "/shop?category=phones", label: "Phones" },
  { href: "/shop?category=tvs", label: "TVs" },
  { href: "/shop?category=laptops", label: "Laptops" },
  { href: "/shop?category=audio", label: "Audio" },
  { href: "/shop?category=gaming", label: "Gaming" },
  { href: "/shop?category=electronics", label: "Electronics" },
  { href: "/shop?category=appliances", label: "Appliances" },
  { href: "/shop?category=furniture", label: "Furniture" },
  { href: "/shop?bestSeller=1", label: "Best sellers" },
  { href: "/shop?sort=newest", label: "What's new", accent: true },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center sm:h-12 sm:w-12" aria-hidden>
            <svg viewBox="0 0 48 48" className="h-full w-full text-[var(--primary)]" fill="none">
              <path
                d="M14 16h20l2 24H12l2-24z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path d="M18 16v-2a6 6 0 0 1 12 0v2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="24" cy="28" r="3.5" fill="currentColor" />
              <path d="M24 31.5V36M20.5 28h7" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="18" cy="24" r="1.2" fill="currentColor" />
              <circle cx="30" cy="24" r="1.2" fill="currentColor" />
              <path d="M19.2 24h4.2M24.6 24H28.8" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </span>
          <span className="leading-none">
            <span className="block text-[1.35rem] font-extrabold tracking-tight sm:text-[1.55rem]">
              <span className="text-[var(--primary)]">Smart</span>{" "}
              <span className="text-[var(--ink)]">Laybuy</span>
            </span>
            <span className="mt-1 block text-[11px] font-medium text-[var(--muted)]">
              Smart way to your gadgets
            </span>
          </span>
        </Link>

        <form action="/shop" className="relative mx-auto hidden min-w-0 max-w-xl flex-1 md:block">
          <input
            type="search"
            name="q"
            placeholder="Search phones, TVs, laptops"
            aria-label="Search products"
            className="h-10 w-full rounded-full border border-transparent bg-[var(--surface)] py-2 pl-4 pr-12 text-sm text-[var(--ink)] outline-none ring-0 placeholder:text-[var(--muted)] focus:border-[var(--line)] focus:bg-white"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--primary)] text-white transition hover:bg-[var(--primary-hover)]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-2.5 text-[var(--ink)] sm:gap-3">
          <a href="tel:098898537" className="hidden text-xs font-semibold lg:inline hover:text-[var(--primary)]">
            09 889 8537
          </a>
          <AuthNav />
          <CartNavLink />
        </div>
      </div>

      <nav className="min-w-0 border-t border-[var(--line)]" aria-label="Shop">
        <div className="mx-auto flex w-full min-w-0 max-w-7xl gap-0.5 overflow-x-auto px-3 py-2 text-sm font-semibold text-[#2a2a2e] sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 transition hover:bg-[var(--surface)] hover:text-[var(--primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                item.accent ? "text-[var(--primary)]" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

    </header>
  );
}

const footerLink =
  "text-white/75 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-[#121212] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-xl font-extrabold tracking-tight">
            <span className="text-[var(--primary)]">Smart</span> Laybuy
          </p>
          <p className="mt-1 text-xs font-semibold text-white/60">Smart way to your gadgets</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
            Kiwi-owned for 11 years. Layby from $20/week, delivered after 10 prompt weekly payments, or buy now at the
            full listed price. Customer service is based in New Zealand.
          </p>
        </div>
        <div className="text-sm md:col-span-2">
          <p className="font-bold">Shop</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/shop" className={footerLink}>
                Shop all
              </Link>
            </li>
            <li>
              <Link href="/shop?category=phones" className={footerLink}>
                Phones
              </Link>
            </li>
            <li>
              <Link href="/shop?category=tvs" className={footerLink}>
                TVs
              </Link>
            </li>
            <li>
              <Link href="/shop?sort=newest" className={footerLink}>
                What&apos;s new
              </Link>
            </li>
            <li>
              <Link href="/laybuy" className={footerLink}>
                How laybuy works
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm md:col-span-2">
          <p className="font-bold">Help</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/help" className={footerLink}>
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/contact" className={footerLink}>
                Contact
              </Link>
            </li>
            <li>
              <Link href="/signup" className={footerLink}>
                Start a laybuy
              </Link>
            </li>
            <li>
              <Link href="/login" className={footerLink}>
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className={footerLink}>
                Terms &amp; conditions
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm md:col-span-3">
          <p className="font-bold">Smart Laybuy Limited</p>
          <ul className="mt-3 space-y-2 text-white/75">
            <li>
              <a href="mailto:info@smartlaybuy.com" className={footerLink}>
                info@smartlaybuy.com
              </a>
            </li>
            <li>
              <a href="tel:098898537" className={footerLink}>
                09 889 8537
              </a>
            </li>
            <li>NZ-wide shipping</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/60 sm:px-6">
          © {new Date().getFullYear()} Smart Laybuy Limited. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export function AnnouncementBar() {
  return (
    <div className="bg-[#121212] text-white">
      <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-[13px] font-medium leading-5 text-white/90 sm:px-6">
        <span>Kiwi-owned for 11 years</span>
        <span className="text-white/35" aria-hidden>
          ·
        </span>
        <span>From $20/week</span>
        <span className="text-white/35" aria-hidden>
          ·
        </span>
        <span>Delivered after 10 prompt payments</span>
        <span className="hidden text-white/35 sm:inline" aria-hidden>
          ·
        </span>
        <span className="hidden sm:inline">NZ-wide shipping</span>
      </p>
    </div>
  );
}
