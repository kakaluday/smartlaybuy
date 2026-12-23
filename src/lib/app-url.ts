/** Canonical production origin. Local/dev still overrides with NEXT_PUBLIC_APP_URL. */
export const DEFAULT_APP_URL = "https://www.smartlaybuy.com";

export function appUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || DEFAULT_APP_URL;
  return raw.replace(/\/+$/, "");
}

export function appPath(path: string) {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${appUrl()}${suffix}`;
}
