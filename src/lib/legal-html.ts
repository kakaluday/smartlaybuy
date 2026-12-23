/**
 * Prepare agreement HTML for display inside the storefront.
 * Rewrites the email document's `body` rule so it cannot shrink the site header.
 * The legal wording is left as stored.
 */
export function scopeEmbeddedLegalHtml(html: string) {
  const source = html ?? "";
  const styleMatch = source.match(/<style[\s\S]*?<\/style>/i);
  const style = styleMatch ? styleMatch[0].replace(/body\s*\{/g, ".legal-doc {") : "";
  const bodyMatch = source.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (bodyMatch) return `${style}${bodyMatch[1]}`;

  // Truncated snapshots can stop mid-<style>. Drop the unclosed tag so the page is not blank.
  const withoutBrokenStyle = source
    .replace(/<style[\s\S]*$/i, "")
    .replace(styleMatch?.[0] ?? "\u0000", "");
  return `${style}${withoutBrokenStyle}`;
}
