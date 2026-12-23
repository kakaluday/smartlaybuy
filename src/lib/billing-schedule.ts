export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const CRON_HOUR_UTC = 9;
export const MAX_CHARGE_ATTEMPTS = 5;
export const PAUSE_PREFIX = "PAUSED";
export const ALERT_MARK = "alerted";

export function addOneWeek(from = new Date()) {
  return new Date(from.getTime() + WEEK_MS);
}

export function weekIndexFor(paidCents: number, weeklyCents: number) {
  if (weeklyCents <= 0) return 1;
  return Math.floor(paidCents / weeklyCents) + 1;
}

export function merchantOrderIdForWeek(orderNumber: string, weekIndex: number) {
  return `${orderNumber}-W${weekIndex}`;
}

export function weeklyChargeRequestId(orderNumber: string, weekIndex: number) {
  return `slb_${orderNumber}_W${weekIndex}`.slice(0, 64);
}

/** Days to wait after attempt 1, 2, 3, 4 before pausing on attempt 5. */
export function retryDelayDays(attempt: number) {
  if (attempt <= 1) return 1;
  if (attempt === 2) return 2;
  if (attempt === 3) return 4;
  return 7;
}

/**
 * Next retry at 09:00 UTC, aligned to the Hostinger daily cron.
 * Using now+24h lands a few seconds after 09:00 and skips the next day's run.
 */
export function nextCronRetryAt(now: Date, attempt: number) {
  const days = retryDelayDays(attempt);
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, CRON_HOUR_UTC, 0, 0, 0),
  );
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + days);
  }
  return next;
}

export function parseChargeAttempt(lastChargeError: string | null | undefined) {
  const match = lastChargeError?.match(/\battempt=(\d+)\b/);
  if (!match) return 0;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function isPausedChargeError(lastChargeError: string | null | undefined) {
  return Boolean(lastChargeError?.startsWith(PAUSE_PREFIX));
}

export function wasMerchantAlerted(lastChargeError: string | null | undefined) {
  return Boolean(lastChargeError?.includes(ALERT_MARK));
}

export function formatChargeError(opts: {
  attempt: number;
  message: string;
  paused?: boolean;
  alerted?: boolean;
}) {
  const parts = [
    opts.paused ? PAUSE_PREFIX : null,
    `attempt=${opts.attempt}`,
    opts.alerted ? ALERT_MARK : null,
    opts.message.replace(/\s+/g, " ").trim(),
  ].filter(Boolean);
  return parts.join(" ").slice(0, 2000);
}

export function consentPaymentMethod(consent: Record<string, unknown>) {
  const pm = consent.payment_method as { id?: string; type?: string } | string | undefined;
  if (typeof pm === "string" && pm.trim()) return { methodId: pm.trim(), methodType: "card" };
  if (pm && typeof pm === "object" && typeof pm.id === "string" && pm.id.trim()) {
    return { methodId: pm.id.trim(), methodType: pm.type || "card" };
  }
  return { methodId: null as string | null, methodType: "card" };
}

export function consentIsVerified(consent: Record<string, unknown> | null | undefined) {
  if (!consent) return false;
  return String(consent.status || "").toUpperCase() === "VERIFIED";
}

export function usableSavedMethod(opts: {
  consent: Record<string, unknown> | null | undefined;
  storedMethodId?: string | null;
}) {
  if (!consentIsVerified(opts.consent)) {
    return { ok: false as const, reason: "Payment consent is missing or not verified" };
  }
  const fromConsent = consentPaymentMethod(opts.consent!);
  const methodId = fromConsent.methodId || opts.storedMethodId?.trim() || null;
  if (!methodId) {
    return { ok: false as const, reason: "No saved payment method on the verified consent" };
  }
  return { ok: true as const, methodId, methodType: fromConsent.methodType };
}
