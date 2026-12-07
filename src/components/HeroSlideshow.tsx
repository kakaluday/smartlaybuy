"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  titleAccent: string;
  subtitle: string;
  imageUrl: string;
  ctaHref: string;
  ctaLabel: string;
};

const AUTO_MS = 6500;

export function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progressKey, setProgressKey] = useState(0);

  const go = useCallback(
    (next: number) => {
      if (!slides.length) return;
      setIndex((next + slides.length) % slides.length);
      setProgressKey((k) => k + 1);
    },
    [slides.length],
  );

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const timer = window.setInterval(() => go(index + 1), AUTO_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, paused, index, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  if (!slides.length) return null;

  return (
    <div
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured categories"
    >
      <div className="relative min-h-[min(78vh,720px)] sm:min-h-[min(72vh,680px)] lg:min-h-[620px]">
        {slides.map((slide, i) => {
          const isActive = i === index;
          return (
            <div
              key={slide.id}
              className={`hero-slide-layer absolute inset-0 ${isActive ? "is-active" : ""}`}
              aria-hidden={!isActive}
            >
              <div className="relative h-full w-full">
                {slide.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={slide.imageUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-center"
                    fetchPriority={i === 0 ? "high" : "low"}
                  />
                ) : (
                  <div className="absolute inset-0 bg-[var(--navy)]" aria-hidden />
                )}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/15 sm:from-black/75 sm:via-black/35 sm:to-transparent"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20"
                  aria-hidden
                />

                <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-28 pt-16 sm:px-6 sm:pb-32 sm:pt-20 lg:justify-center lg:pb-28 lg:pt-12">
                  <div className={`max-w-xl text-white lg:max-w-2xl ${isActive ? "hero-copy-in" : ""}`}>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/90 sm:text-xs">
                      {slide.eyebrow}
                    </p>
                    <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.06] drop-shadow-sm sm:text-4xl lg:text-[2.85rem] xl:text-5xl">
                      {slide.title}{" "}
                      <span className="text-white">{slide.titleAccent}</span>
                    </h1>
                    <p className="mt-4 max-w-lg text-base text-white/92 sm:text-lg">{slide.subtitle}</p>

                    <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-white/88 sm:text-sm">
                      <li className="flex items-center gap-1.5">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--primary)]" aria-hidden />
                        From $20 / week
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--primary)]" aria-hidden />
                        10 prompt payments, then delivery
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--primary)]" aria-hidden />
                        Or buy now at the full price
                      </li>
                    </ul>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <Link
                        href={slide.ctaHref}
                        className="inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-6 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-black/25 hover:bg-[var(--primary-hover)]"
                        tabIndex={isActive ? 0 : -1}
                      >
                        {slide.ctaLabel}
                      </Link>
                      <Link
                        href="/laybuy"
                        className="inline-flex h-11 items-center rounded-full border-2 border-white/40 bg-white/10 px-5 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm hover:bg-white/20"
                        tabIndex={isActive ? 0 : -1}
                      >
                        How laybuy works
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(index - 1)}
            className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55 sm:left-5 lg:h-11 lg:w-11"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(index + 1)}
            className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55 sm:right-5 lg:h-11 lg:w-11"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      ) : null}

      <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-black/30 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Go to ${slide.eyebrow}`}
                  aria-current={i === index ? "true" : undefined}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide transition sm:text-xs ${
                    i === index ? "bg-white text-[var(--ink)]" : "bg-white/15 text-white hover:bg-white/25"
                  }`}
                >
                  {slide.eyebrow}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden h-1 w-24 overflow-hidden rounded-full bg-white/25 sm:block">
                <div
                  key={progressKey}
                  className={`h-full origin-left rounded-full bg-white ${paused ? "hero-progress-paused" : "hero-progress"}`}
                />
              </div>
              <div className="flex gap-1.5">
                {slides.map((slide, i) => (
                  <button
                    key={`dot-${slide.id}`}
                    type="button"
                    aria-label={`Show slide ${i + 1}`}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => go(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === index ? "w-7 bg-white" : "w-2 bg-white/45 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
