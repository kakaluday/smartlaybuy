type Bucket = { hits: number[] };

const buckets = new Map<string, Bucket>();

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSec: number };

function prune(hits: number[], windowMs: number, now: number) {
  const cutoff = now - windowMs;
  let i = 0;
  while (i < hits.length && hits[i] <= cutoff) i += 1;
  if (i > 0) hits.splice(0, i);
}

/** In-memory sliding window. Suitable for a single Hostinger Node process. */
export function takeRateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  const bucket = buckets.get(key) ?? { hits: [] };
  prune(bucket.hits, windowMs, now);
  if (bucket.hits.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.hits[0] + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { ok: false, retryAfterSec };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { ok: true };
}

export function resetRateLimitStore() {
  buckets.clear();
}

export function clientIp(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimitResponse(retryAfterSec: number) {
  return new Response(JSON.stringify({ error: "Too many requests. Please wait and try again." }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(retryAfterSec),
    },
  });
}

export const AUTH_WINDOW_MS = 15 * 60 * 1000;
export const AUTH_IP_LIMIT = 20;
export const AUTH_EMAIL_LIMIT = 8;
export const SYNC_WINDOW_MS = 10 * 60 * 1000;
export const SYNC_IP_LIMIT = 30;
