import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { CartNavLink } from "@/components/CartNavLink";

const NAV = [
  { href: "/shop", label: "Shop All" },
  { href: "/shop?category=phones", label: "Phones" },
  { href: "/shop?category=tvs", label: "TVs" },
  { href: "/shop?category=laptops", label: "Laptops" },
  { href: "/shop?category=audio", label: "Audio" },
  { href: "/shop?category=gaming", label: "Gaming" },
  { href: "/shop?category=electronics", label: "Electronics" },
  { href: "/shop?category=appliances", label: "Appliances" },
  { href: "/shop?category=furniture", label: "Furniture" },
  { href: "/shop?bestSeller=1", label: "Best Sellers" },
  { href: "/shop?sort=newest", label: "What's New", accent: true },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 bg-white shadow-[0_1px_0_var(--line)]">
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
            <span className="block text-[1.65rem] font-extrabold tracking-tight sm:text-[1.85rem]">
              <span className="text-[var(--primary)]">Smart</span>{" "}
              <span className="text-[var(--ink)]">Laybuy</span>
            </span>
            <span className="mt-1 block text-[11px] font-medium tracking-wide text-[var(--muted)] sm:text-xs">
              Smart way to your gadgets
            </span>
          </span>
        </Link>

        <form action="/shop" className="relative mx-auto hidden min-w-0 max-w-xl flex-1 md:block">
          <input
            type="search"
            name="q"
            placeholder="I'm looking for..."
            className="h-9 w-full rounded-full border-0 bg-[var(--surface)] py-2 pl-4 pr-12 text-sm text-[var(--ink)] outline-none ring-0 placeholder:text-[var(--muted)] focus:bg-[#eeeef2]"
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

      <nav className="min-w-0 border-t border-[var(--line)]">
        <div className="mx-auto flex w-full min-w-0 max-w-7xl gap-1 overflow-x-auto px-3 py-2 text-[13px] font-semibold uppercase tracking-wide text-[#555] sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={`whitespace-nowrap px-2.5 py-1 transition hover:text-[var(--primary)] ${
                item.accent ? "text-[var(--primary)]" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-1.5 text-xs text-[var(--muted)] sm:px-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href="/shop" className="font-semibold text-[var(--ink)] hover:text-[var(--primary)]">
              Quick Shop
            </Link>
            <Link href="/laybuy" className="font-semibold text-[var(--ink)] hover:text-[var(--primary)]">
              How it works
            </Link>
          </p>
          <p>
            From <strong className="text-[var(--ink)]">$20/wk</strong> · Delivered after 10 prompt payments · NZ-wide
            shipping
          </p>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-4 sm:px-6">
        <div>
          <p className="text-lg font-extrabold text-[var(--primary)]">Smart Laybuy</p>
          <p className="mt-0.5 text-xs font-semibold text-[var(--muted)]">Smart way to your gadgets</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Kiwi-owned layby from $20/week. Delivered after 10 prompt weekly payments, or buy now at the full price.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-bold">Shop</p>
          <ul className="mt-2 space-y-1.5 text-[var(--muted)]">
            <li>
              <Link href="/shop" className="hover:text-[var(--primary)]">
                Quick Shop
              </Link>
            </li>
            <li>
              <Link href="/shop?sort=newest" className="hover:text-[var(--primary)]">
                What&apos;s New
              </Link>
            </li>
            <li>
              <Link href="/shop?bestSeller=1" className="hover:text-[var(--primary)]">
                Best Sellers
              </Link>
            </li>
            <li>
              <Link href="/laybuy" className="hover:text-[var(--primary)]">
                How Smartlaybuy works
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-bold">Customer Service</p>
          <ul className="mt-2 space-y-1.5 text-[var(--muted)]">
            <li>
              <Link href="/help" className="hover:text-[var(--primary)]">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[var(--primary)]">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:text-[var(--primary)]">
                Join / Sign up
              </Link>
            </li>
            <li>
              <a href="tel:098898537" className="hover:text-[var(--primary)]">
                09 889 8537
              </a>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-bold">Smart Laybuy Limited</p>
          <ul className="mt-2 space-y-1.5 text-[var(--muted)]">
            <li>
              <Link href="/legal/terms" className="hover:text-[var(--primary)]">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[var(--primary)]">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--line)] py-4 text-center text-xs text-[var(--muted)]">
        © {new Date().getFullYear()} Smart Laybuy Limited · All rights reserved.
      </div>
    </footer>
  );
}

export function AnnouncementBar() {
  return null;
}
