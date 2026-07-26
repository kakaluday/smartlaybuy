export function money(cents: number, currency = "NZD") {
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

/** Weekly Smartlaybuy options: $20, $50, $80, $100. */
export const WEEKLY_AMOUNT_CENTS = [2000, 5000, 8000, 10000] as const;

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
