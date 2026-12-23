const DEFAULT_ADMIN_EMAILS = ["contact@newgenweb.tech"];

export function adminEmailAllowlist() {
  const raw = process.env.ADMIN_EMAILS?.trim();
  const listed = (raw ? raw.split(",") : DEFAULT_ADMIN_EMAILS)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return listed.length > 0 ? listed : DEFAULT_ADMIN_EMAILS;
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  return adminEmailAllowlist().includes(email.trim().toLowerCase());
}
