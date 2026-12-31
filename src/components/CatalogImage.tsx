"use client";

import { useEffect, useRef, useState } from "react";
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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [trackedSrc, setTrackedSrc] = useState(src);
  const [candidate, setCandidate] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(options.length === 0);
  const active = options[candidate] ?? "";

  if (src !== trackedSrc) {
    setTrackedSrc(src);
    setCandidate(0);
    setLoaded(false);
    setFailed(imageCandidates(src).length === 0);
  }

  useEffect(() => {
    const node = imgRef.current;
    if (!node || !active || !node.complete) return;
    if (node.naturalWidth > 0) setLoaded(true);
  }, [active]);

  if (failed || !active) {
    return (
      <div className={`catalog-image-fallback ${className}`} role="img" aria-label={`${alt} image unavailable`}>
        <b>SLB</b>
        <span>Photo coming soon</span>
      </div>
    );
  }

  return (
    <span className={`catalog-image-shell ${loaded ? "is-loaded" : ""} ${className}`}>
      <span className="catalog-image-loader" aria-hidden>
        SLB
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={active}
        ref={imgRef}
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
    </span>
  );
}
