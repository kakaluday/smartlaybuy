import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getSessionUserId } from "@/lib/session";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your Smart Laybuy account.",
};

export default async function LoginPage() {
  const userId = await getSessionUserId();
  if (userId) redirect("/account");

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Account</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Sign in</h1>
      <p className="mt-3 text-[var(--muted)]">Use the email and password from when you created your account.</p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </div>
  );
}
