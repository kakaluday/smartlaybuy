import { timingSafeEqual } from "crypto";

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Cron auth: Authorization Bearer only. Query-string secrets are rejected.
 * Fails closed when CRON_SECRET is unset.
 */
export function authorizeCronRequest(req: Request, secret = process.env.CRON_SECRET?.trim() || "") {
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return false;
  const bearer = header.slice(7).trim();
  if (!bearer) return false;
  return safeEqual(bearer, secret);
}
