"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  titleAccent: string;
  subtitle: string;
  imageUrl: string;
  ctaHref: string;
  ctaLabel: string;
  tone?: "sky" | "navy" | "orange";
};

const TONE: Record<NonNullable<HeroSlide["tone"]>, string> = {
  sky: "bg-[#3b9dd6]",
  navy: "bg-[#1b2a4a]",
  orange: "bg-[#f07a28]",
};

export function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 5500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (!slides.length) return null;
  const active = slides[index] ?? slides[0];

  return (
    <div
      className="grid gap-4 lg:grid-cols-[1.7fr_1fr]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <section
        className={`relative overflow-hidden rounded-[var(--radius)] ${TONE[active.tone ?? "sky"]}`}
        aria-roledescription="carousel"
        aria-label="Featured products"
      >
        <div className="grid min-h-[300px] sm:min-h-[360px] lg:min-h-[400px] sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
          <div className="relative z-[1] flex flex-col justify-center px-5 py-6 text-white sm:px-7 sm:py-8 lg:px-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/85">{active.eyebrow}</p>
            <h1 className="mt-2 max-w-[13ch] text-[1.75rem] font-extrabold leading-[1.12] sm:text-3xl lg:text-4xl">
              {active.title}{" "}
              <span className="block sm:inline">{active.titleAccent}</span>
            </h1>
            <p className="mt-3 max-w-[22ch] text-sm text-white/90">{active.subtitle}</p>
            <Link
              href={active.ctaHref}
              className="mt-5 inline-flex h-10 w-fit items-center rounded-full bg-[var(--primary)] px-5 text-xs font-bold uppercase tracking-wide text-white hover:bg-[var(--primary-hover)]"
            >
              {active.ctaLabel}
            </Link>

            <div className="mt-6 flex gap-2">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show slide ${i + 1}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => setIndex(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === index ? "w-7 bg-white" : "w-2 bg-white/45 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative min-h-[240px] sm:min-h-full">
            {slides.map((slide, i) => (
              <div
                key={slide.id}
                className={`hero-slide absolute inset-0 flex items-center justify-center p-3 sm:p-4 lg:pr-5 lg:pl-2 ${
                  i === index ? "is-active" : ""
                }`}
                aria-hidden={i !== index}
              >
                {slide.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={slide.imageUrl}
                    alt=""
                    className="h-full max-h-[240px] w-full object-contain drop-shadow-md sm:max-h-none"
                  />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <Link
          href="/signup"
          className="relative flex min-h-[150px] flex-col justify-between overflow-hidden rounded-[var(--radius)] bg-[var(--orange)] p-5 text-white"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-white/90">New here?</p>
            <h2 className="mt-1 text-2xl font-extrabold">Join today!</h2>
            <p className="mt-2 text-sm text-white/90">Create your account in minutes.</p>
          </div>
          <span className="mt-4 inline-flex h-10 w-fit items-center rounded-full bg-[var(--primary)] px-4 text-xs font-bold uppercase">
            Join now
          </span>
        </Link>

        <Link
          href="/laybuy"
          className="relative flex min-h-[150px] flex-col justify-between overflow-hidden rounded-[var(--radius)] bg-[var(--navy)] p-5 text-white"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-white/90">How it works</p>
            <h2 className="mt-1 text-2xl font-extrabold">From $20 a week</h2>
            <p className="mt-2 text-sm text-white/90">No credit check. Ships when paid.</p>
          </div>
          <span className="mt-4 inline-flex h-10 w-fit items-center rounded-full bg-[var(--primary)] px-4 text-xs font-bold uppercase">
            Learn more
          </span>
        </Link>
      </div>
    </div>
  );
}
