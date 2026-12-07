import Link from "next/link";
import { HeroSlideshow, type HeroSlide } from "@/components/HeroSlideshow";
import { ProductCard } from "@/components/ProductCard";
import { CatalogImage } from "@/components/CatalogImage";
import {
  getCategories,
  getFeaturedProducts,
  getNewArrivals,
  getPopularProducts,
  getProductsByCategory,
} from "@/lib/catalog";
import "./home.css";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER = ["phones", "tvs", "laptops", "audio", "gaming", "appliances", "furniture", "smart-watches"];

const HERO_BACKGROUNDS: Record<string, string> = {
  electronics: "/hero/hero-electronics.png",
  tvs: "/hero/hero-tvs.png",
  phones: "/hero/hero-phones.png",
  computers: "/hero/hero-computers.png",
  audio: "/hero/hero-audio.png",
  furniture: "/hero/hero-furniture.png",
};

export default async function HomePage() {
  const [featured, popular, tvs, phones, laptops, gaming, audio, newArrivals, categories] = await Promise.all([
    getFeaturedProducts(8),
    getPopularProducts(5),
    getProductsByCategory("tvs", 5),
    getProductsByCategory("phones", 5),
    getProductsByCategory("laptops", 5),
    getProductsByCategory("gaming", 3),
    getProductsByCategory("audio", 3),
    getNewArrivals(5),
    getCategories(),
  ]);

  const categoryTiles = await Promise.all(
    CATEGORY_ORDER.map(async (slug) => {
      const category = categories.find((item) => item.slug === slug);
      if (!category) return null;
      const sample = await getProductsByCategory(slug, 1);
      return { ...category, imageUrl: sample[0]?.imageUrl ?? "" };
    }),
  ).then((rows) => rows.filter(Boolean) as Array<(typeof categories)[number] & { imageUrl: string }>);

  const heroSlides: HeroSlide[] = [
    {
      id: "electronics",
      eyebrow: "Shop all",
      title: "All",
      titleAccent: "electronics",
      subtitle: "Phones, TVs, laptops and more — laybuy from $20/week, or buy now at the full price.",
      imageUrl: HERO_BACKGROUNDS.electronics,
      ctaHref: "/shop?category=electronics",
      ctaLabel: "Shop electronics",
    },
    {
      id: "tvs",
      eyebrow: "TVs",
      title: "Big screens,",
      titleAccent: "small payments",
      subtitle: "From $20 a week. Delivered after 10 prompt payments.",
      imageUrl: HERO_BACKGROUNDS.tvs,
      ctaHref: "/shop?category=tvs",
      ctaLabel: "Shop TVs",
    },
    {
      id: "phones",
      eyebrow: "Mobile phones",
      title: "Latest",
      titleAccent: "phones",
      subtitle: "Genuine layby from $20/week, or buy now at the full price.",
      imageUrl: HERO_BACKGROUNDS.phones,
      ctaHref: "/shop?category=phones",
      ctaLabel: "Shop phones",
    },
    {
      id: "computers",
      eyebrow: "Computers & tablets",
      title: "Work & play,",
      titleAccent: "pay weekly",
      subtitle: "Laptops and tablets on Smartlaybuy.",
      imageUrl: HERO_BACKGROUNDS.computers,
      ctaHref: "/shop?category=laptops",
      ctaLabel: "Shop computers",
    },
    {
      id: "audio",
      eyebrow: "Audio & accessories",
      title: "Sound that",
      titleAccent: "fits your budget",
      subtitle: "Headphones, speakers & gear from $20/wk.",
      imageUrl: HERO_BACKGROUNDS.audio,
      ctaHref: "/shop?category=audio",
      ctaLabel: "Shop audio",
    },
    {
      id: "furniture",
      eyebrow: "Furniture",
      title: "Furnish home,",
      titleAccent: "pay over time",
      subtitle: "Laybuy furniture, delivered after 10 prompt payments.",
      imageUrl: HERO_BACKGROUNDS.furniture,
      ctaHref: "/shop?category=furniture",
      ctaLabel: "Shop furniture",
    },
  ];

  return (
    <div className="home-page">
      <section className="home-hero">
        <HeroSlideshow slides={heroSlides} />
      </section>

      <section className="home-promises">
        <span>
          <b>✓</b>No credit check to start
        </span>
        <span>
          <b>↻</b>10 prompt weekly payments
        </span>
        <span>
          <b>◇</b>Or buy at the full price
        </span>
        <span>
          <b>→</b>NZ-wide shipping
        </span>
      </section>

      <section className="home-categories">
        <SectionHeading eyebrow="Discover" title="Shop by category" href="/shop" link="View all products" />
        <div className="home-category-grid">
          {categoryTiles.map((category) => (
            <Link href={`/shop?category=${category.slug}`} key={category.id} className="home-category-card">
              <div>
                <p>{category.name}</p>
                <span>{category._count.products} products</span>
                <b>Explore →</b>
              </div>
              <CatalogImage src={category.imageUrl} alt={category.name} eager />
            </Link>
          ))}
        </div>
      </section>

      <ProductSection
        eyebrow="Curated for you"
        title="Featured products"
        copy="Standout technology and customer favourites, selected for SmartLayBuy."
        href="/shop"
        products={featured}
      />
      <ProductSection
        eyebrow="Trending now"
        title="Popular this week"
        copy="The products customers are viewing and choosing right now."
        href="/shop"
        products={popular}
        contrast
      />
      <CategoryFeature
        eyebrow="Big-screen entertainment"
        title="TVs for every room"
        copy="Discover 4K, OLED and smart TVs with a clear weekly payment plan from start to finish."
        href="/shop?category=tvs"
        products={tvs}
        image={tvs[0]?.imageUrl}
      />
      <ProductSection
        eyebrow="Stay connected"
        title="Mobile phones"
        copy="Shop the latest smartphones on laybuy, or buy now at the full listed price."
        href="/shop?category=phones"
        products={phones}
      />
      <ProductSection
        eyebrow="Just landed"
        title="New arrivals"
        copy="The newest additions to the SmartLayBuy catalogue."
        href="/shop?sort=newest"
        products={newArrivals}
        soft
      />

      <section className="home-account-cta">
        <div>
          <p>YOUR SMARTLAYBUY ACCOUNT</p>
          <h2>
            Every payment.
            <br />
            Perfectly clear.
          </h2>
          <span>
            See the amount paid, balance remaining, next payment, history, and order status in one place.
          </span>
          <div>
            <Link href="/signup">
              Create an account <b>→</b>
            </Link>
            <Link href="/login">Sign in</Link>
          </div>
        </div>
        <aside>
          <small>ACTIVE LAYBUY</small>
          <h3>Your progress at a glance</h3>
          <div>
            <span>Amount paid</span>
            <b>$840</b>
          </div>
          <i>
            <b />
          </i>
          <div>
            <span>Remaining</span>
            <b>$560</b>
          </div>
          <p>Next payment · Friday</p>
        </aside>
      </section>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  copy,
  href,
  link,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
  href: string;
  link: string;
}) {
  return (
    <header className="home-section-head">
      <div>
        <p>{eyebrow}</p>
        <h2>{title}</h2>
        {copy && <span>{copy}</span>}
      </div>
      <Link href={href}>{link} →</Link>
    </header>
  );
}

function ProductSection({
  eyebrow,
  title,
  copy,
  href,
  products,
  contrast = false,
  soft = false,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  href: string;
  products: Awaited<ReturnType<typeof getFeaturedProducts>>;
  contrast?: boolean;
  soft?: boolean;
}) {
  if (!products.length) return null;
  return (
    <section className={`home-products ${contrast ? "contrast" : ""} ${soft ? "soft" : ""}`}>
      <SectionHeading eyebrow={eyebrow} title={title} copy={copy} href={href} link="Shop all" />
      <div className="home-product-grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} eagerImage />
        ))}
      </div>
    </section>
  );
}

function CategoryFeature({
  eyebrow,
  title,
  copy,
  href,
  products,
  image,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  href: string;
  products: Awaited<ReturnType<typeof getFeaturedProducts>>;
  image?: string;
}) {
  if (!products.length) return null;
  return (
    <section className="home-category-feature">
      <div className="category-feature-banner">
        <div>
          <p>{eyebrow}</p>
          <h2>{title}</h2>
          <span>{copy}</span>
          <Link href={href}>
            Shop TVs <b>→</b>
          </Link>
        </div>
        <CatalogImage src={image ?? ""} alt="Featured television" eager />
      </div>
      <div className="home-product-grid compact">
        {products.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} eagerImage />
        ))}
      </div>
    </section>
  );
}
