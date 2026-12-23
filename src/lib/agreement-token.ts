import { createHmac, timingSafeEqual } from "crypto";

const DEFAULT_TTL_SEC = 60 * 60 * 24 * 90;

function tokenSecret() {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return secret;
}

function sign(payload: string) {
  return createHmac("sha256", tokenSecret()).update(payload).digest("base64url");
}

export function signAgreementToken(orderNumber: string, ttlSec = DEFAULT_TTL_SEC, now = Date.now()) {
  const exp = Math.floor(now / 1000) + ttlSec;
  const payload = Buffer.from(JSON.stringify({ orderNumber, exp, purpose: "agreement" }), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyAgreementToken(token: string | null | undefined, orderNumber: string, now = Date.now()) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;

  const expected = sign(payload);
  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  } catch {
    return false;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      orderNumber?: string;
      exp?: number;
      purpose?: string;
    };
    if (data.purpose !== "agreement") return false;
    if (data.orderNumber !== orderNumber) return false;
    if (!data.exp || data.exp < Math.floor(now / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

export function printableAgreementPath(orderNumber: string, token: string) {
  return `/agreement/order/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(token)}`;
}
