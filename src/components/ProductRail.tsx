"use client";

import { useRef, type ReactNode } from "react";

export function ProductRail({ label, children }: { label: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);

  function scrollByDir(direction: number) {
    const node = scroller.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({
      left: direction * Math.max(node.clientWidth * 0.8, 240),
      behavior: reduced ? "auto" : "smooth",
    });
  }

  return (
    <div className="home-rail-wrap">
      <button
        type="button"
        className="home-rail-btn prev"
        aria-label={`Show previous ${label}`}
        onClick={() => scrollByDir(-1)}
      >
        <Chevron />
      </button>
      <button
        type="button"
        className="home-rail-btn next"
        aria-label={`Show next ${label}`}
        onClick={() => scrollByDir(1)}
      >
        <Chevron right />
      </button>
      <div
        ref={scroller}
        className="home-rail"
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            scrollByDir(1);
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            scrollByDir(-1);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Chevron({ right = false }: { right?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d={right ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
