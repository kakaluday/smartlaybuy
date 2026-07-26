import Link from "next/link";

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Account</h1>
      <p className="mt-3 text-[var(--muted)]">
        Create an account to receive your Smartlaybuy agreement by email, then track instalments once checkout is live.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/signup"
          className="inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-semibold text-white"
        >
          Sign up
        </Link>
        <Link
          href="/legal/smartlaybuy-agreement"
          className="inline-flex h-11 items-center rounded-full border border-[var(--ink)] px-5 text-sm font-semibold"
        >
          View agreement template
        </Link>
      </div>
    </div>
  );
}
