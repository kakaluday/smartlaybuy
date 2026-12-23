export function money(cents: number, currency = "NZD") {
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

/** Weekly Smartlaybuy options: $20, $40, $50, $60, $80, $100. */
export const WEEKLY_AMOUNT_CENTS = [2000, 4000, 5000, 6000, 8000, 10000] as const;

export const WEEKLY_AMOUNT_COPY = "$20, $40, $50, $60, $80, or $100";

export type WeeklyAmountCents = (typeof WEEKLY_AMOUNT_CENTS)[number];

export function isWeeklyAmountCents(value: number): value is WeeklyAmountCents {
  return (WEEKLY_AMOUNT_CENTS as readonly number[]).includes(value);
}

export function weeklyOptionsFor(priceCents: number) {
  return WEEKLY_AMOUNT_CENTS.filter((w) => w < priceCents).map((weeklyCents) => ({
    weeklyCents,
    weeks: Math.ceil(priceCents / weeklyCents),
  }));
}

export function weeksFor(priceCents: number, weeklyCents: number) {
  if (weeklyCents <= 0) return 1;
  return Math.ceil(priceCents / weeklyCents);
}

export function effectiveWeekly(priceCents: number, weeklyPick = 2000) {
  const options = weeklyOptionsFor(priceCents);
  return (
    options.find((o) => o.weeklyCents === weeklyPick) ??
    options[0] ?? {
      weeklyCents: Math.min(weeklyPick, priceCents),
      weeks: 1,
    }
  );
}

export function parseGallery(galleryJson: string): string[] {
  try {
    const parsed = JSON.parse(galleryJson) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
