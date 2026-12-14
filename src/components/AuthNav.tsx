import Link from "next/link";
import { HeaderLogoutButton } from "@/components/HeaderLogoutButton";
import { getCurrentUser } from "@/lib/session";

export async function AuthNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href="/login" className="text-xs font-semibold hover:text-[var(--accent)]">
          Sign in
        </Link>
        <Link href="/signup" className="hidden text-xs font-semibold sm:inline hover:text-[var(--accent)]">
          Join
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/account" className="hidden text-xs font-semibold sm:inline hover:text-[var(--accent)]">
        My account
      </Link>
      <HeaderLogoutButton />
    </>
  );
}
