/**
 * Prepare agreement HTML for display inside the storefront.
 * Rewrites the email document's `body` rule so it cannot shrink the site header.
 * The legal wording is left as stored.
 */
export function scopeEmbeddedLegalHtml(html: string) {
  const styleMatch = html.match(/<style[\s\S]*?<\/style>/i);
  const style = styleMatch ? styleMatch[0].replace(/body\s*\{/g, ".legal-doc {") : "";
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : html.replace(styleMatch?.[0] ?? "\u0000", "");
  return `${style}${body}`;
}
