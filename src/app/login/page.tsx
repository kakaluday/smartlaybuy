import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { safeNextPath } from "@/lib/safe-next";
import { getSessionUserId } from "@/lib/session";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your Smart Laybuy account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next, "/account");
  const userId = await getSessionUserId();
  if (userId) redirect(nextPath);

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <p className="page-kicker">Account</p>
        <h1>Welcome back.</h1>
        <p>Sign in to see your laybuy agreements, payments, and the gadgets you are paying off.</p>
        <ul className="auth-points">
          <li>No credit check</li>
          <li>Kiwi-owned 11 years</li>
          <li>$15 NZ shipping</li>
        </ul>
      </aside>
      <div className="auth-card glass-panel">
        <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Use the email and password from when you created your account.</p>
        <div className="mt-6">
          <LoginForm nextPath={nextPath} />
        </div>
      </div>
    </div>
  );
}
