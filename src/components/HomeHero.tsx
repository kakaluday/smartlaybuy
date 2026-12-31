"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { tweenHero } from "@/lib/motion";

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
  title: string;
  sub: string;
  cta: string;
  href: string;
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
    title: "Latest phones, from $20 a week.",
    sub: "No credit check. Pay from $20 a week, or buy now at the full price.",
    cta: "Shop phones",
    href: "/shop?category=phones",
    images: [
      {
        src: "/hero/stage-galaxy-s26.webp",
        alt: "Samsung Galaxy S26 phones",
        width: 1168,
        height: 626,
        className: "shot-galaxy",
      },
      {
        src: "/hero/stage-iphone-17.webp",
        alt: "Apple iPhone 17",
        width: 723,
        height: 1265,
        className: "shot-iphone",
      },
    ],
  },
  {
    id: "computers",
    label: "Tablets and laptops",
    title: "iPad and MacBook, paid weekly.",
    sub: "From $20 a week, or buy now at the full listed price.",
    cta: "Shop laptops",
    href: "/shop?category=laptops",
    images: [
      {
        src: "/hero/stage-ipad-pro.webp",
        alt: "Apple iPad Pro with keyboard",
        width: 1164,
        height: 885,
        className: "shot-ipad",
      },
      {
        src: "/hero/stage-macbook-air.webp",
        alt: "Apple MacBook Air",
        width: 1412,
        height: 863,
        className: "shot-mac",
      },
    ],
  },
  {
    id: "screen",
    label: "TVs and audio",
    title: "Screens and sound, on laybuy.",
    sub: "From $20 a week, no credit check. Or buy now at the full price.",
    cta: "Shop TVs",
    href: "/shop?category=tvs",
    images: [
      {
        src: "/hero/stage-crystal-uhd.webp",
        alt: "Samsung Crystal UHD television",
        width: 1463,
        height: 899,
        className: "shot-tv",
      },
      {
        src: "/hero/stage-airpods-max.webp",
        alt: "Apple AirPods Max",
        width: 782,
        height: 853,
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
      <motion.div
        key={slide.id}
        className={`home-hero-glow tone-${slide.id}`}
        aria-hidden
        initial={reduce ? false : { opacity: 0.35 }}
        animate={{ opacity: 1 }}
        transition={tweenHero}
      />
      <div
        className="home-hero-deck"
        aria-roledescription="carousel"
        aria-label="Featured gadgets"
        tabIndex={0}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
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
            <motion.div
              key={item.id}
              className={`home-hero-frame ${active ? "is-active" : ""}`}
              aria-hidden={!active}
              inert={!active}
              initial={false}
              animate={
                reduce
                  ? { opacity: active ? 1 : 0, y: 0 }
                  : { opacity: active ? 1 : 0, y: active ? 0 : 12 }
              }
              transition={tweenHero}
            >
              <div className="home-hero-copy">
                <p className="home-kicker">
                  <span className="home-kicker-dot" aria-hidden />
                  Kiwi-owned layby · 11 years
                </p>
                <h1 id={active ? "home-heading" : undefined}>{item.title}</h1>
                <p className="home-lead">{item.sub}</p>
                <div className="home-hero-actions">
                  <Link href="/signup" className="home-btn home-btn-primary" tabIndex={active ? 0 : -1}>
                    Start a laybuy
                  </Link>
                  <Link href={item.href} className="home-btn home-btn-ghost" tabIndex={active ? 0 : -1}>
                    {item.cta}
                  </Link>
                </div>
                <ul className="home-hero-points">
                  <li>No credit check</li>
                  <li>From $20/week</li>
                  <li>Kiwi-owned 11 years</li>
                  <li>$15 NZ shipping</li>
                </ul>
              </div>
              <div className="home-hero-stage">
                {item.images.map((image) => (
                  <span key={image.src} className={`home-hero-figure ${image.className}`}>
                    <Image
                      src={image.src}
                      alt={active ? image.alt : ""}
                      width={image.width}
                      height={image.height}
                      priority={slideIndex === 0}
                      sizes="(max-width: 860px) 86vw, 36vw"
                      className="home-hero-shot"
                      style={{ width: "100%", height: "auto" }}
                    />
                    <Image
                      src={image.src}
                      alt=""
                      aria-hidden
                      width={image.width}
                      height={image.height}
                      sizes="(max-width: 860px) 86vw, 36vw"
                      className="home-hero-reflect"
                      style={{ width: "100%", height: "auto" }}
                    />
                  </span>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="home-hero-nav">
        <button type="button" className="home-hero-arrow" aria-label="Previous slide" onClick={() => go(index - 1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="home-hero-caption" aria-live="polite">
          {slide.label}
        </p>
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
        <button type="button" className="home-hero-arrow" aria-label="Next slide" onClick={() => go(index + 1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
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
