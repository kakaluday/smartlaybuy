"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const AUTO_MS = 7000;

export type HeroVisual = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className: string;
};

export type HeroSlide = {
  id: string;
  label: string;
  line: string;
  images: HeroVisual[];
};

/**
 * Hero stills are official press or product-gallery photos, saved locally as WebP.
 * iPhone 17 — Apple Newsroom, 9 Sep 2025, “Apple debuts iPhone 17”.
 *   https://www.apple.com/newsroom/images/2025/09/apple-debuts-iphone-17/article/Apple-iPhone-17-hero-250909_inline.jpg.large_2x.jpg
 * Galaxy S26 family — Samsung Newsroom Canada, Feb 2026.
 *   https://img.global.news.samsung.com/ca/wp-content/uploads/2026/02/Galaxy-S26_Family.jpg
 *   https://news.samsung.com/ca/samsung-unveils-galaxy-s26-series-our-most-intuitive-galaxy-ai-phone-yet
 * iPad Pro — Apple Newsroom, 15 Oct 2025, “Apple introduces the powerful new iPad Pro with the M5 chip”.
 *   https://www.apple.com/newsroom/images/2025/10/apple-introduces-the-powerful-new-ipad-pro-with-the-m5-chip/article/Apple-iPad-Pro-hero-251015_big.jpg.large_2x.jpg
 * MacBook Air — Apple Newsroom, 5 Mar 2025, M4 MacBook Air in sky blue.
 *   https://www.apple.com/newsroom/images/2025/03/apple-introduces-the-new-macbook-air-with-the-m4-chip-and-a-sky-blue-color/article/Apple-MacBook-Air-sky-blue-250305_big.jpg.large_2x.jpg
 * Crystal UHD — Samsung Canada gallery, 75-inch DU8000.
 *   https://images.samsung.com/is/image/samsung/p6pim/ca/un75du8000fxzc/gallery/ca-crystal-uhd-du8000-un75du8000fxzc-544919044
 * AirPods Max — Apple Newsroom, 9 Sep 2024, AirPods Max colour lineup.
 *   https://www.apple.com/newsroom/images/2024/09/apple-introduces-airpods-4/article/Apple-AirPods-Max-color-lineup-240909_big.jpg.large_2x.jpg
 */
export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "phones",
    label: "Phones",
    line: "iPhone 17 and Galaxy S26. Laybuy from $20 a week.",
    images: [
      {
        src: "/hero/stage-galaxy-s26.webp",
        alt: "Samsung Galaxy S26 phones",
        width: 1800,
        height: 1350,
        className: "shot-galaxy",
      },
      {
        src: "/hero/stage-iphone-17.webp",
        alt: "Apple iPhone 17",
        width: 797,
        height: 1400,
        className: "shot-iphone",
      },
    ],
  },
  {
    id: "computers",
    label: "Tablets and laptops",
    line: "iPad Pro and MacBook Air. Delivered after 10 prompt payments.",
    images: [
      {
        src: "/hero/stage-ipad-pro.webp",
        alt: "Apple iPad Pro with keyboard",
        width: 1488,
        height: 1126,
        className: "shot-ipad",
      },
      {
        src: "/hero/stage-macbook-air.webp",
        alt: "Apple MacBook Air",
        width: 1600,
        height: 973,
        className: "shot-mac",
      },
    ],
  },
  {
    id: "screen",
    label: "TVs and audio",
    line: "Crystal UHD and AirPods Max. Or buy now at the full listed price.",
    images: [
      {
        src: "/hero/stage-crystal-uhd.webp",
        alt: "Samsung Crystal UHD television",
        width: 1800,
        height: 1105,
        className: "shot-tv",
      },
      {
        src: "/hero/stage-airpods-max.webp",
        alt: "Apple AirPods Max",
        width: 1058,
        height: 1169,
        className: "shot-pods",
      },
    ],
  },
];

export function HomeHero() {
  const slides = HERO_SLIDES;
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const paused = held || userPaused || reduce;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const go = useCallback(
    (next: number) => {
      setIndex((next + slides.length) % slides.length);
    },
    [slides.length],
  );

  useEffect(() => {
    if (reduce || paused || slides.length < 2) return;
    const timer = window.setInterval(() => go(index + 1), AUTO_MS);
    return () => window.clearInterval(timer);
  }, [reduce, paused, index, go, slides.length]);

  const slide = slides[index];

  return (
    <section className={`home-hero ${paused || reduce ? "is-paused" : ""}`} aria-labelledby="home-heading">
      <div className={`home-hero-glow tone-${slide.id}`} aria-hidden />
      <div className="home-hero-inner">
        <div className="home-hero-copy">
          <p className="home-kicker">
            <span className="home-kicker-dot" aria-hidden />
            Kiwi-owned layby · 11 years
          </p>
          <h1 id="home-heading">The latest gadgets, from $20 a week.</h1>
          <p className="home-lead">
            No credit check to start. We deliver after 10 prompt weekly payments, or you can buy now at the full listed
            price.
          </p>
          <p className="home-hero-line" aria-live="polite">
            {slide.line}
          </p>
          <div className="home-hero-actions">
            <Link href="/signup" className="home-btn home-btn-primary">
              Start a laybuy
            </Link>
            <Link href="/shop" className="home-btn home-btn-ghost">
              Shop now
            </Link>
          </div>
          <ul className="home-hero-points">
            <li>No credit check</li>
            <li>10 weekly payments</li>
            <li>Kiwi-owned 11 years</li>
            <li>NZ-wide shipping</li>
          </ul>
        </div>

        <div
          className="home-hero-stage"
          aria-roledescription="carousel"
          aria-label="Featured gadgets"
          tabIndex={0}
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              go(index + 1);
            }
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              go(index - 1);
            }
          }}
        >
          {slides.map((item, slideIndex) => {
            const active = slideIndex === index;
            return (
              <div
                key={item.id}
                className={`home-hero-frame ${active ? "is-active" : ""}`}
                aria-hidden={!active}
                inert={!active}
              >
                {item.images.map((image) => (
                  <Image
                    key={image.src}
                    src={image.src}
                    alt={active ? image.alt : ""}
                    width={image.width}
                    height={image.height}
                    priority={slideIndex === 0}
                    sizes="(max-width: 860px) 92vw, 48vw"
                    className={`home-hero-shot ${image.className}`}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <div className="home-hero-nav">
        <div className="home-hero-dots" role="group" aria-label="Choose a hero slide">
          {slides.map((item, slideIndex) => (
            <button
              key={item.id}
              type="button"
              className="home-hero-dot"
              aria-label={item.label}
              aria-current={slideIndex === index ? "true" : undefined}
              onClick={() => go(slideIndex)}
            >
              <i />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="home-hero-pause"
          aria-pressed={userPaused || reduce}
          onClick={() => setUserPaused((value) => !value)}
        >
          {userPaused || reduce ? "Play" : "Pause"}
        </button>
      </div>
    </section>
  );
}
