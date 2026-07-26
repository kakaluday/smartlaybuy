"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function SignupForm() {
  const router = useRouter();
  const [sameAsDelivery, setSameAsDelivery] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ number: string; message: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      password: String(form.get("password") || ""),
      dateOfBirth: String(form.get("dateOfBirth") || ""),
      address: String(form.get("address") || ""),
      deliveryAddress: String(form.get("deliveryAddress") || ""),
      homePhone: String(form.get("homePhone") || ""),
      mobilePhone: String(form.get("mobilePhone") || ""),
      idType: String(form.get("idType") || ""),
      idNumber: String(form.get("idNumber") || ""),
      sameAsDelivery,
      acceptTerms: form.get("acceptTerms") === "on",
      acceptAge: form.get("acceptAge") === "on",
    };

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Signup failed");
        setLoading(false);
        return;
      }
      setSuccess({ number: data.agreementNumber, message: data.message });
      setTimeout(() => {
        router.push(`/account/agreement/${data.agreementNumber}`);
      }, 1200);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-6">
        <h2 className="text-xl font-semibold text-[var(--ink)]">You&apos;re signed up</h2>
        <p className="mt-2 text-[var(--muted)]">{success.message}</p>
        <p className="mt-4 text-sm">
          Agreement <strong>{success.number}</strong>
        </p>
        <Link
          href={`/account/agreement/${success.number}`}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-semibold text-white"
        >
          View your contract
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">Account</h2>
        <Field label="Full legal name" name="name" required autoComplete="name" />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          hint="At least 8 characters"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">Customer details</h2>
        <p className="text-sm text-[var(--muted)]">
          These details appear on your Smartlaybuy sale agreement (same fields as our layby contract).
        </p>
        <Field label="Date of birth" name="dateOfBirth" type="date" required />
        <Field label="Address" name="address" required autoComplete="street-address" />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={sameAsDelivery}
            onChange={(e) => setSameAsDelivery(e.target.checked)}
            className="size-4 accent-[var(--primary)]"
          />
          Delivery address same as above
        </label>
        {!sameAsDelivery ? (
          <Field label="Delivery address" name="deliveryAddress" required />
        ) : (
          <input type="hidden" name="deliveryAddress" value="" />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Home phone" name="homePhone" type="tel" autoComplete="tel" />
          <Field label="Mobile" name="mobilePhone" type="tel" required autoComplete="tel" />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">Identification</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">ID type</span>
            <select
              name="idType"
              required
              className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
              defaultValue=""
            >
              <option value="" disabled>
                Select…
              </option>
              <option>Drivers Licence</option>
              <option>Passport</option>
              <option>18+ Card</option>
              <option>Other</option>
            </select>
          </label>
          <Field label="ID number" name="idNumber" required />
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 text-sm">
        <p className="font-semibold text-[var(--ink)]">Electronic execution</p>
        <p className="text-[var(--muted)]">
          By creating an account you receive a copy of the Smartlaybuy Agreement and Notice of Cancellation by email,
          and agree to our Terms of Trade (layby under the Fair Trading Act).
        </p>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="acceptTerms" required className="mt-1 size-4 accent-[var(--primary)]" />
          <span>
            I have read and agree to the{" "}
            <Link href="/legal/terms" className="font-semibold text-[var(--primary)] underline">
              Terms and Conditions of Sale
            </Link>
            , and consent to electronic notices.
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="acceptAge" required className="mt-1 size-4 accent-[var(--primary)]" />
          <span>I confirm I am at least 18 years of age, and the information I provided is true and correct.</span>
        </label>
      </section>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
      >
        {loading ? "Creating account…" : "Create account & email my contract"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  autoComplete,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  hint?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
      />
      {hint ? <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span> : null}
    </label>
  );
}
