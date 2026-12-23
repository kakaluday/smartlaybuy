/** Allow only same-origin relative paths so login/signup cannot open-redirect. */
export function safeNextPath(raw: string | null | undefined, fallback = "/account") {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return fallback;
  }
  return value;
}
