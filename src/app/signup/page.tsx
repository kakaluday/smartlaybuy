import Link from "next/link";
import { SignupForm } from "@/components/SignupForm";

export const metadata = {
  title: "Sign up",
  description: "Create your Smart Laybuy account and receive your Smartlaybuy agreement by email.",
};

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">Smartlaybuy</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Create your account</h1>
      <p className="mt-3 text-[var(--muted)]">
        We&apos;ll capture the same customer details as our layby contract and email you a signed electronic copy of
        the Smartlaybuy Agreement (including your Fair Trading Act cancellation notice).
      </p>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Already have an account?{" "}
        <Link href="/account" className="font-semibold text-[var(--primary)]">
          Sign in
        </Link>
      </p>
      <div className="mt-10">
        <SignupForm />
      </div>
    </div>
  );
}
