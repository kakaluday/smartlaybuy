import Link from "next/link";
import { SignupForm } from "@/components/SignupForm";

export const metadata = {
  title: "Sign up",
  description:
    "Create your Smart Laybuy account. Laybuy delivers after 10 prompt weekly payments, or buy now at the full listed price. Your agreement is emailed to you.",
};

export default function SignupPage() {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <p className="page-kicker">Smartlaybuy</p>
        <h1>Create your account.</h1>
        <p>
          Laybuy delivers your item after 10 prompt weekly payments. You can also buy now at the full listed price.
          Shipping is $15 anywhere in New Zealand. We&apos;ll capture the same customer details as our layby contract
          and email you a signed electronic copy of the Smartlaybuy Agreement (including your Fair Trading Act
          cancellation notice).
        </p>
        <ul className="auth-points">
          <li>No credit check</li>
          <li>From $20/week</li>
          <li>Kiwi-owned 11 years</li>
        </ul>
      </aside>
      <div className="auth-card glass-panel">
        <p className="text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[var(--accent)]">
            Sign in
          </Link>
        </p>
        <div className="mt-6">
          <SignupForm />
        </div>
      </div>
    </div>
  );
}
