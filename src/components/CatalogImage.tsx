"use client";

import { useRef, useState } from "react";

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
  const [trackedSrc, setTrackedSrc] = useState(src);
  const [inView, setInView] = useState(eager);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(!src);
  const observerRef = useRef<IntersectionObserver | null>(null);

  if (src !== trackedSrc) {
    setTrackedSrc(src);
    setLoaded(false);
    setFailed(!src);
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

  if (failed || !src) {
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
          ref={bindImg}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : null}
    </span>
  );
}
