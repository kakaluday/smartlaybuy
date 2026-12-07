/** Accept NZ dd/mm/yyyy or ISO yyyy-mm-dd and return ISO yyyy-mm-dd. */
export function normalizeDob(value: string): string | null {
  const trimmed = value.trim();
  const nz = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  let day: number;
  let month: number;
  let year: number;
  if (nz) {
    day = Number(nz[1]);
    month = Number(nz[2]);
    year = Number(nz[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return null;
  }

  const currentYear = new Date().getFullYear();
  if (year < 1900 || year > currentYear) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function isAtLeast18(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const hadBirthday =
    today.getMonth() > month - 1 || (today.getMonth() === month - 1 && today.getDate() >= day);
  if (!hadBirthday) age -= 1;
  return age >= 18;
}

export function dobError(value: string) {
  if (!value.trim()) return "Date of birth is required";
  const iso = normalizeDob(value);
  if (!iso) return "Enter a valid date of birth (dd/mm/yyyy)";
  if (!isAtLeast18(iso)) return "You need to be 18 or older";
  return "";
}

export function maskDobInput(value: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const digits = value.replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter((part) => part.length > 0);
  return parts.join("/");
}
