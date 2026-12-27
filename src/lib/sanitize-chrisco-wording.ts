/**
 * Strip customer-facing "Chrisco" / "Chrisco hamper" wording.
 * Image URLs, gallery paths, slugs, and external ids are left unchanged.
 * Text that does not contain those words is returned as-is.
 */

const CUSTOMER_WORDING = /chrisco|hamper/i;

function tidyRemovedWording(value: string) {
  return value
    .replace(/\bchrisco\s+hampers?\b/gi, " ")
    .replace(/\bchrisco\b/gi, " ")
    .replace(/\bhampers?\b/gi, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/^[\s,.;:!?/-]+|[\s,.;:!?/-]+$/g, "")
    .trim();
}

export function stripCustomerFacingChriscoWording(value: string) {
  if (!CUSTOMER_WORDING.test(value)) return value;
  return tidyRemovedWording(value);
}

export function sanitizeCustomerFacingBrand(brand: string) {
  if (!CUSTOMER_WORDING.test(brand)) return brand;
  const cleaned = tidyRemovedWording(brand);
  if (cleaned) return cleaned;
  return "Smart Laybuy";
}

export function sanitizeSpecsJson(specsJson: string) {
  if (!CUSTOMER_WORDING.test(specsJson)) return specsJson;
  try {
    const parsed = JSON.parse(specsJson) as unknown;
    if (!Array.isArray(parsed)) return specsJson;
    const next = parsed.map((row) => {
      if (!Array.isArray(row) || row.length < 2) return row;
      const label = typeof row[0] === "string" ? row[0] : String(row[0] ?? "");
      const value = typeof row[1] === "string" ? row[1] : String(row[1] ?? "");
      if (!CUSTOMER_WORDING.test(label) && !CUSTOMER_WORDING.test(value)) return row;
      const cleanedLabel = stripCustomerFacingChriscoWording(label);
      const titledLabel = cleanedLabel ? cleanedLabel.charAt(0).toUpperCase() + cleanedLabel.slice(1) : label;
      const cleanedValue = CUSTOMER_WORDING.test(value) ? stripCustomerFacingChriscoWording(value) || value : value;
      return [titledLabel, cleanedValue];
    });
    return JSON.stringify(next);
  } catch {
    return specsJson;
  }
}

type PublicProductText = {
  name?: string | null;
  brand?: string | null;
  description?: string | null;
  specsJson?: string | null;
};

export function sanitizePublicProductText<T extends PublicProductText>(product: T): T {
  const name =
    typeof product.name === "string" ? stripCustomerFacingChriscoWording(product.name) || product.name : product.name;
  const brand =
    typeof product.brand === "string"
      ? sanitizeCustomerFacingBrand(product.brand)
      : product.brand;
  const description =
    typeof product.description === "string"
      ? stripCustomerFacingChriscoWording(product.description) || product.description
      : product.description;
  const specsJson = typeof product.specsJson === "string" ? sanitizeSpecsJson(product.specsJson) : product.specsJson;

  return {
    ...product,
    ...(name !== undefined ? { name } : {}),
    ...(brand !== undefined ? { brand } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(specsJson !== undefined ? { specsJson } : {}),
  };
}
