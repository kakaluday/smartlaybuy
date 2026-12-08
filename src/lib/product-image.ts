import "server-only";
import manifest from "../../data/product-image-manifest.json";

type ImageIds = {
  slug?: string | null;
  externalId?: string | null;
  id?: string | null;
};

const byUrl = manifest.byUrl as Record<string, string>;
const bySlug = manifest.bySlug as Record<string, string>;
const byExternalId = manifest.byExternalId as Record<string, string>;

/**
 * Prefer a synced local file, then a slug/id replacement for a missing or
 * broken URL, then the original remote URL. An empty string means the
 * existing "Photo coming soon" placeholder.
 */
export function resolveProductImage(src: string | null | undefined, ids?: ImageIds) {
  const url = (src ?? "").trim();
  if (url.startsWith("/products/") || url.startsWith("/hero/")) return url;
  const local = url ? byUrl[url] : "";
  if (local) return local;

  const slug = ids?.slug?.trim();
  if (slug && bySlug[slug]) return bySlug[slug];
  const externalId = ids?.externalId?.trim() || ids?.id?.trim();
  if (externalId && byExternalId[externalId]) return byExternalId[externalId];
  return url;
}

export function localizeGallery(galleryJson: string, ids?: ImageIds) {
  try {
    const parsed = JSON.parse(galleryJson) as unknown;
    if (!Array.isArray(parsed)) return galleryJson;
    return JSON.stringify(
      parsed.map((item) => (typeof item === "string" ? resolveProductImage(item, ids) : item)),
    );
  } catch {
    return galleryJson;
  }
}
