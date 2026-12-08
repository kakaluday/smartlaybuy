"use client";

import { useRef, useState } from "react";
import { productImagePath } from "@/lib/image-hash";

function imageCandidates(src: string) {
  const value = src.trim();
  if (!value) return [];
  if (value.startsWith("/")) return [value];
  if (/^https?:\/\//i.test(value)) {
    const local = productImagePath(value);
    return local === value ? [value] : [local, value];
  }
  return [value];
}

function nearViewport(node: HTMLElement) {
  const rect = node.getBoundingClientRect();
  return rect.top < window.innerHeight + 400 && rect.bottom > -400;
}

export function CatalogImage({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const options = imageCandidates(src);
  const [trackedSrc, setTrackedSrc] = useState(src);
  const [candidate, setCandidate] = useState(0);
  const [inView, setInView] = useState(eager);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(options.length === 0);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const active = options[candidate] ?? "";

  if (src !== trackedSrc) {
    setTrackedSrc(src);
    setCandidate(0);
    setLoaded(false);
    setFailed(imageCandidates(src).length === 0);
    if (eager) setInView(true);
  }

  function bindShell(node: HTMLSpanElement | null) {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!node || eager || inView || failed) return;
    if (nearViewport(node)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    observerRef.current = observer;
  }

  function bindImg(node: HTMLImageElement | null) {
    if (!node) return;
    if (node.complete && node.naturalWidth > 0) setLoaded(true);
    else if (node.complete && node.src && node.naturalWidth === 0) setFailed(true);
  }

  if (failed || !active) {
    return (
      <div className={`catalog-image-fallback ${className}`} role="img" aria-label={`${alt} image unavailable`}>
        <b>SLB</b>
        <span>Photo coming soon</span>
      </div>
    );
  }

  return (
    <span ref={bindShell} className={`catalog-image-shell ${loaded ? "is-loaded" : ""} ${className}`}>
      <span className="catalog-image-loader" aria-hidden>
        SLB
      </span>
      {inView ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={active}
          ref={bindImg}
          src={active}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (candidate + 1 < options.length) {
              setCandidate(candidate + 1);
              setLoaded(false);
            } else {
              setFailed(true);
            }
          }}
        />
      ) : null}
    </span>
  );
}
