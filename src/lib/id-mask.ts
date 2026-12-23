/** Customer-facing ID display: last 4 characters only. Full value stays in the database. */
export function maskIdNumber(idNumber: string | null | undefined) {
  const value = (idNumber || "").trim();
  if (!value) return "—";
  if (value.length <= 4) return "*".repeat(value.length);
  return `${"*".repeat(Math.max(4, value.length - 4))}${value.slice(-4)}`;
}

export function idNumberLast4(idNumber: string | null | undefined) {
  const value = (idNumber || "").trim();
  if (!value) return "";
  return value.slice(-4);
}
