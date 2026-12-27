import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { CartNavLink } from "@/components/CartNavLink";

const NAV = [
  { href: "/shop", label: "Shop all" },
  { href: "/laybuy", label: "How it works" },
  { href: "/about", label: "About" },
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

function Mark() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="slb-mark" x1="8" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6ae7ff" />
          <stop offset="1" stopColor="#2a56f6" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#slb-mark)" />
      <path
        d="M14 31c5.2-7.2 8.2-7.2 10.2-7.2 2.4 0 4.2 1.2 6.2-2.2 1.6-2.6 3-4.4 5.6-6.2"
        stroke="#041016"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="35.2" cy="14.2" r="2.3" fill="#041016" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center sm:h-11 sm:w-11">
            <Mark />
          </span>
          <span className="leading-none">
            <span className="block text-[1.2rem] font-semibold tracking-tight sm:text-[1.35rem]">
              <span className="text-[var(--accent)]">Smart</span> <span className="text-[var(--ink)]">Laybuy</span>
            </span>
            <span className="mt-1 block text-[11px] font-medium tracking-wide text-[var(--muted)]">
              Kiwi tech, paid weekly
            </span>
          </span>
        </Link>

        <form action="/shop" className="relative mx-auto hidden min-w-0 max-w-xl flex-1 md:block">
          <input
            type="search"
            name="q"
            placeholder="Search phones, TVs, laptops"
            aria-label="Search products"
            className="h-10 w-full rounded-full border border-[var(--line)] bg-[var(--surface)] py-2 pl-4 pr-12 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--primary)] text-white transition hover:bg-[var(--primary-hover)]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-2.5 text-[var(--ink)] sm:gap-3">
          <a href="tel:098898537" className="hidden text-xs font-semibold lg:inline hover:text-[var(--accent)]">
            09 889 8537
          </a>
          <AuthNav />
          <CartNavLink />
        </div>
      </div>

      <nav className="min-w-0 border-t border-[var(--line)]" aria-label="Shop">
        <div className="mx-auto flex w-full min-w-0 max-w-7xl gap-0.5 overflow-x-auto px-3 py-1.5 text-sm font-medium text-[var(--muted)] sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 transition hover:bg-white/5 hover:text-[var(--ink)] ${
                item.accent ? "text-[var(--accent)]" : ""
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
  "text-white/72 transition hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[#08090e] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-xl font-semibold tracking-tight">
            <span className="text-[var(--accent)]">Smart</span> Laybuy
          </p>
          <p className="mt-1 text-xs font-medium tracking-wide text-white/60">Kiwi tech, paid weekly</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/72">
            Kiwi-owned for 11 years. Layby from $20/week, or buy now at the
            full listed price. $15 shipping across New Zealand. Customer service is based here.
          </p>
        </div>
        <div className="text-sm md:col-span-2">
          <p className="font-semibold">Shop</p>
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
          <p className="font-semibold">Help</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/about" className={footerLink}>
                About
              </Link>
            </li>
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
            <li>
              <Link href="/legal/privacy" className={footerLink}>
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm md:col-span-3">
          <p className="font-semibold">Smart Laybuy Limited</p>
          <ul className="mt-3 space-y-2 text-white/72">
            <li>
              <a href="mailto:sales@smartlaybuy.com" className={footerLink}>
                New orders: sales@smartlaybuy.com
              </a>
            </li>
            <li>
              <a href="mailto:contact@smartlaybuy.com" className={footerLink}>
                Post-sales: contact@smartlaybuy.com
              </a>
            </li>
            <li>
              <a href="tel:098898537" className={footerLink}>
                09 889 8537
              </a>
            </li>
            <li>$15 NZ-wide shipping</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/55 sm:px-6">
          © {new Date().getFullYear()} Smart Laybuy Limited. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export function AnnouncementBar() {
  return (
    <div className="site-announcement">
      <p>
        <span>Kiwi-owned 11 years</span>
        <span>No credit check</span>
        <span>From $20/week</span>
        <span>$15 NZ shipping</span>
      </p>
    </div>
  );
}
