import Link from "next/link";
import type { ReactNode } from "react";
import { CatalogImage } from "@/components/CatalogImage";
import { ProductCard } from "@/components/ProductCard";
import { ProductRail } from "@/components/ProductRail";
import { findDevicesByName, getCategories, getFeaturedProducts, getPopularProducts, getProductsByCategory } from "@/lib/catalog";
import { effectiveWeekly } from "@/lib/money";
import { canonicalStoredSlug } from "@/lib/slug";
import "./home.css";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER = ["phones", "tvs", "laptops", "audio", "gaming", "appliances", "furniture", "smart-watches"];

const ACCESSORY_NAME =
  /case|cover|keyboard|charger|cable|protector|battery|adapter|holder|dock|\bfilm\b|stand|mount|selfie|tempered/i;

type CatalogProduct = Awaited<ReturnType<typeof getFeaturedProducts>>[number];

export default async function HomePage() {
  const [featured, popular, categories, iphones, galaxies, ipads, categorySamples] = await Promise.all([
    getFeaturedProducts(12),
    getPopularProducts(12),
    getCategories(),
    findDevicesByName("iPhone 17", 30),
    findDevicesByName("Galaxy S26", 30),
    findDevicesByName("iPad Pro 11", 24),
    Promise.all(CATEGORY_ORDER.map((slug) => getProductsByCategory(slug, 1))),
  ]);

  const showcase = pickShowcase(iphones, galaxies, ipads, featured);
  const showcaseIds = new Set(showcase.map((product) => product.id));
  const featuredShown = preferFresh(featured, showcaseIds).slice(0, 8);
  const featuredIds = new Set(featuredShown.map((product) => product.id));
  const popularShown = preferFresh(
    popular,
    new Set([...showcaseIds, ...featuredIds]),
  ).slice(0, 8);

  const categoryTiles = CATEGORY_ORDER.map((slug, index) => {
    const category = categories.find((item) => item.slug === slug);
    if (!category || category._count.products < 1) return null;
    return { ...category, imageUrl: categorySamples[index]?.[0]?.imageUrl ?? "" };
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-hero-panel">
          <div className="home-hero-copy">
            <p className="home-kicker">
              <span className="home-kicker-dot" aria-hidden />
              Kiwi-owned layby · 11 years
            </p>
            <h1 id="home-heading">The latest gadgets, from $20 a week.</h1>
            <p className="home-lead">
              No credit check to start. We deliver after 10 prompt weekly payments, or you can buy now at the full
              listed price.
            </p>
            <div className="home-hero-actions">
              <Link href="/signup" className="home-btn home-btn-primary">
                Start a laybuy
              </Link>
              <Link href="/shop" className="home-btn home-btn-ghost">
                Shop now
              </Link>
            </div>
          </div>

          {showcase.length ? (
            <div className="home-hero-stage">
              {showcase.map((product, index) => (
                <HeroProduct key={product.id} product={product} lead={index === 0} />
              ))}
              <p className="home-hero-note">
                Laybuy from $20 a week. On laybuy, the item is delivered after 10 prompt payments — not before.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="home-trust" aria-label="Why Smart Laybuy">
        <ul>
          <TrustItem
            icon="check"
            title="No credit check"
            copy="Genuine layby. We do not run a credit check to get you started."
          />
          <TrustItem
            icon="weeks"
            title="10 weekly payments"
            copy="We deliver after 10 prompt weekly payments."
          />
          <TrustItem
            icon="kiwi"
            title="Kiwi-owned, 11 years"
            copy="Customer service is based in New Zealand."
          />
          <TrustItem icon="ship" title="NZ-wide shipping" copy="We ship across New Zealand." />
        </ul>
      </section>

      <section className="home-section" aria-labelledby="how-heading">
        <div className="home-wrap">
          <SectionHeading
            id="how-heading"
            eyebrow="How laybuy works"
            title="Three steps. Then we deliver."
            copy="Smart Laybuy is genuine layby, not buy-now-pay-later. You do not receive the item first."
          />
          <ol className="home-steps">
            <li>
              <span>01</span>
              <h3>Choose your gadget</h3>
              <p>Browse phones, TVs, laptops and more. Start a laybuy, or buy now at the full listed price.</p>
            </li>
            <li>
              <span>02</span>
              <h3>Pay weekly from $20</h3>
              <p>No credit check to get started, and no interest is added to the listed price.</p>
            </li>
            <li>
              <span>03</span>
              <h3>We deliver after 10 prompt payments</h3>
              <p>The item is sent after those payments, not before. NZ-wide shipping is available.</p>
            </li>
          </ol>
          <p className="home-fine">
            Delivery, cancellation, storage and redelivery charges can apply, as set out in our{" "}
            <Link href="/legal/terms">Terms</Link>. Our Terms also allow a creditworthiness check where the law
            permits.{" "}
            <Link href="/laybuy">Read how laybuy works</Link>.
          </p>
        </div>
      </section>

      {categoryTiles.length ? (
        <section className="home-section home-section-tight" aria-labelledby="categories-heading">
          <div className="home-wrap">
            <SectionHeading
              id="categories-heading"
              eyebrow="Catalogue"
              title="Shop by category"
              href="/shop"
              link="View all products"
            />
            <div className="home-category-grid">
              {categoryTiles.map((category, index) => (
                <Link href={`/shop?category=${category.slug}`} key={category.id} className="home-cat">
                  <span className="home-cat-media">
                    <CatalogImage
                      src={category.imageUrl}
                      alt=""
                      eager={index < 4}
                      className="home-cat-img"
                    />
                  </span>
                  <span className="home-cat-meta">
                    <span>{tidyCategoryName(category.name)}</span>
                    <small>{category._count.products} products</small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {featuredShown.length ? (
        <section className="home-section" aria-labelledby="featured-heading">
          <div className="home-wrap">
            <SectionHeading
              id="featured-heading"
              eyebrow="Featured"
              title="From the catalogue"
              copy="Phones, home tech and everyday gadgets you can laybuy or buy outright."
              href="/shop"
              link="Shop all"
            />
            <div className="home-product-grid">
              {featuredShown.map((product, index) => (
                <ProductCard key={product.id} product={product} eagerImage={index < 4} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {popularShown.length ? (
        <section className="home-section home-section-tight" aria-labelledby="popular-heading">
          <div className="home-wrap">
            <SectionHeading
              id="popular-heading"
              eyebrow="Popular"
              title="More to look at"
              copy="A further selection from the catalogue."
              href="/shop?bestSeller=1"
              link="Best sellers"
            />
            <ProductRail label="Popular products">
              {popularShown.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </ProductRail>
          </div>
        </section>
      ) : null}

      <section className="home-section" aria-labelledby="buynow-heading">
        <div className="home-wrap">
          <div className="home-buynow">
            <div>
              <p className="home-eyebrow">Buy outright</p>
              <h2 id="buynow-heading">Buy now at the full listed price.</h2>
              <p>
                Every item can be purchased outright, instead of on a weekly laybuy. Same catalogue. Same Kiwi team.
              </p>
            </div>
            <Link href="/shop" className="home-btn home-btn-primary">
              Shop now
            </Link>
          </div>
        </div>
      </section>

      <section className="home-section home-section-tight" aria-labelledby="faq-heading">
        <div className="home-wrap home-faq-wrap">
          <SectionHeading
            id="faq-heading"
            eyebrow="FAQ"
            title="Questions, answered plainly"
            href="/help"
            link="Read all questions"
          />
          <div className="home-faq">
            <Faq
              q="Do you run a credit check?"
              a="Smart Laybuy is genuine layby, not buy-now-pay-later credit. We do not run a credit check to get you started. Our Terms allow a creditworthiness assessment where the law permits."
            />
            <Faq
              q="When is the item delivered?"
              a="On laybuy, we deliver after 10 prompt weekly payments. You do not receive the item before those payments. NZ-wide shipping is available. You can also buy now at the full listed price."
            />
            <Faq
              q="Can I buy it outright?"
              a="Yes. Every item can be bought now at the full listed price."
            />
            <Faq
              q="What if I miss a payment?"
              a="Your layby term is extended to cover that missed instalment. The total amount payable does not increase because of a missed payment, and we do not charge default fees for a missed instalment."
            />
          </div>
        </div>
      </section>

      <section className="home-close" aria-labelledby="close-heading">
        <div className="home-wrap home-close-panel">
          <div>
            <p className="home-kicker">
              <span className="home-kicker-dot" aria-hidden />
              Kiwi customer service
            </p>
            <h2 id="close-heading">Start a laybuy, or talk to us.</h2>
            <p>Create an account to begin. If you would rather speak to someone in New Zealand, call or email.</p>
          </div>
          <div className="home-close-actions">
            <Link href="/signup" className="home-btn home-btn-primary">
              Start a laybuy
            </Link>
            <Link href="/login" className="home-btn home-btn-ghost">
              Sign in
            </Link>
            <a href="tel:098898537" className="home-btn home-btn-ghost">
              09 889 8537
            </a>
            <a href="mailto:info@smartlaybuy.com" className="home-btn home-btn-ghost">
              info@smartlaybuy.com
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

function compactMoney(cents: number) {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

function tidyCategoryName(name: string) {
  return name.replace(/\bTvs\b/g, "TVs");
}

function pickCheapest(items: CatalogProduct[], pattern: RegExp) {
  return items
    .filter((item) => pattern.test(item.name) && !ACCESSORY_NAME.test(item.name) && item.imageUrl)
    .sort((a, b) => a.priceCents - b.priceCents || a.name.localeCompare(b.name))[0];
}

function pickShowcase(
  iphones: CatalogProduct[],
  galaxies: CatalogProduct[],
  ipads: CatalogProduct[],
  fallback: CatalogProduct[],
) {
  const chosen = [
    pickCheapest(iphones, /iPhone 17(?!\s*Pro)/i) ??
      pickCheapest(iphones, /iPhone 17/i) ??
      pickCheapest(fallback, /iPhone/i),
    pickCheapest(galaxies, /Galaxy S26(?!\s*(Ultra|\+))/i) ??
      pickCheapest(galaxies, /Galaxy S26/i) ??
      pickCheapest(fallback, /Galaxy/i),
    pickCheapest(ipads, /iPad Pro 11/i) ?? pickCheapest(ipads, /iPad/i) ?? pickCheapest(fallback, /iPad|MacBook|TV/i),
  ].filter((item): item is CatalogProduct => Boolean(item));

  const seen = new Set<string>();
  const unique = chosen.filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
  if (unique.length >= 3) return unique.slice(0, 3);
  for (const item of fallback) {
    if (unique.length >= 3) break;
    if (!seen.has(item.id) && item.imageUrl) {
      seen.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}

function preferFresh(items: CatalogProduct[], used: Set<string>) {
  const fresh = items.filter((item) => !used.has(item.id));
  return fresh.length >= 4 ? fresh : items;
}

function HeroProduct({ product, lead }: { product: CatalogProduct; lead: boolean }) {
  const slug = canonicalStoredSlug(product.brand, product.slug);
  const weekly = effectiveWeekly(product.priceCents, 2000);
  return (
    <Link href={`/product/${slug}`} className={`home-hero-card${lead ? " is-lead" : ""}`}>
      <span className="home-hero-photo">
        <CatalogImage src={product.imageUrl} alt="" eager className="home-hero-img" />
      </span>
      <span className="home-hero-card-copy">
        <span className="home-hero-name">{product.name}</span>
        <span className="home-hero-week">From {compactMoney(weekly.weeklyCents)}/wk</span>
        <span className="home-hero-full">Buy now {compactMoney(product.priceCents)}</span>
      </span>
    </Link>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  copy,
  href,
  link,
}: {
  id: string;
  eyebrow: string;
  title: string;
  copy?: string;
  href?: string;
  link?: string;
}) {
  return (
    <header className="home-section-head">
      <div>
        <p className="home-eyebrow">{eyebrow}</p>
        <h2 id={id}>{title}</h2>
        {copy ? <p className="home-section-copy">{copy}</p> : null}
      </div>
      {href && link ? (
        <Link href={href} className="home-text-link">
          {link}
        </Link>
      ) : null}
    </header>
  );
}

function TrustItem({
  icon,
  title,
  copy,
}: {
  icon: "check" | "weeks" | "kiwi" | "ship";
  title: string;
  copy: string;
}) {
  return (
    <li>
      <span className="home-trust-icon" aria-hidden>
        <TrustIcon name={icon} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{copy}</small>
      </span>
    </li>
  );
}

function TrustIcon({ name }: { name: "check" | "weeks" | "kiwi" | "ship" }) {
  if (name === "check") {
    return (
      <svg viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.75" />
        <path d="M8.5 12.2l2.3 2.3 4.7-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "weeks") {
    return (
      <svg viewBox="0 0 24 24" fill="none">
        <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.75" />
        <path d="M8 3.5V7M16 3.5V7M4 10h16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "kiwi") {
    return (
      <svg viewBox="0 0 24 24" fill="none">
        <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        <circle cx="12" cy="11" r="1.6" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M3 8h11v8H3zM14 11h4l3 3v2h-7" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <circle cx="7.5" cy="17.5" r="1.5" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="17" cy="17.5" r="1.5" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

function Faq({ q, a }: { q: string; a: ReactNode }) {
  return (
    <details>
      <summary>{q}</summary>
      <p>{a}</p>
    </details>
  );
}
