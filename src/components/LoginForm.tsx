"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export function LoginForm({ nextPath = "/account" }: { nextPath?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      let data: { error?: string } = {};
      try {
        data = await res.json();
      } catch {
        setError("Unexpected server response. Please try again.");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      window.location.assign(nextPath);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
        />
      </label>

      {error ? <p className="note-error">{error}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-center text-sm text-[var(--muted)]">
        New here?{" "}
        <Link
          href={nextPath && nextPath !== "/account" ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"}
          className="font-semibold text-[var(--accent)]"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
