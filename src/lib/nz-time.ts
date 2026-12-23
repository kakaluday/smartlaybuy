const NZ_TZ = "Pacific/Auckland";

export function nzDate(date: Date) {
  return date.toLocaleDateString("en-NZ", {
    timeZone: NZ_TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function nzDateTime(date: Date) {
  return date.toLocaleString("en-NZ", {
    timeZone: NZ_TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  });
}

/** Agreement-page timestamps, e.g. 24/12/2026, 2:31:52 am in Pacific/Auckland. */
export function nzSentAt(date: Date) {
  return date.toLocaleString("en-NZ", { timeZone: NZ_TZ });
}
