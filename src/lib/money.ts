export function money(cents: number, currency = "NZD") {
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

/** Weekly FlexiLaybuy options starting at $20, matching the live store model. */
export function weeklyOptionsFor(priceCents: number) {
  const min = 2000; // $20
  const options = [2000, 2500, 3000, 4000, 5000, 7500, 10000];
  return options
    .filter((w) => w >= min && w < priceCents)
    .map((weeklyCents) => ({
      weeklyCents,
      weeks: Math.ceil(priceCents / weeklyCents),
    }));
}

export function effectiveWeekly(priceCents: number, weeklyPick = 2000) {
  const options = weeklyOptionsFor(priceCents);
  return options.find((o) => o.weeklyCents === weeklyPick) ?? options[0] ?? {
    weeklyCents: Math.min(weeklyPick, priceCents),
    weeks: 1,
  };
}

export function parseGallery(galleryJson: string): string[] {
  try {
    const parsed = JSON.parse(galleryJson) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
