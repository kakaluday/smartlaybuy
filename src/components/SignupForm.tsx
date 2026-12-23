"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { dobError, maskDobInput, normalizeDob } from "@/lib/dob";

type FieldErrors = Record<string, string>;

export function SignupForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [sameAsDelivery, setSameAsDelivery] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [success, setSuccess] = useState<{ number: string; message: string } | null>(null);

  function collectErrors(form: FormData): FieldErrors {
    const next: FieldErrors = {};
    const requiredText: Array<[string, string]> = [
      ["name", "Full legal name is required"],
      ["email", "Email is required"],
      ["address", "Address is required"],
      ["mobilePhone", "Mobile is required"],
      ["idNumber", "ID number is required"],
    ];
    for (const [name, message] of requiredText) {
      if (!String(form.get(name) || "").trim()) next[name] = message;
    }
    const email = String(form.get("email") || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email";

    const password = String(form.get("password") || "");
    if (!password) next.password = "Password is required";
    else if (password.length < 8) next.password = "Password must be at least 8 characters";

    const dob = String(form.get("dateOfBirth") || "");
    const dobMessage = dobError(dob);
    if (dobMessage) next.dateOfBirth = dobMessage;

    if (!sameAsDelivery && String(form.get("deliveryAddress") || "").trim().length < 5) {
      next.deliveryAddress = "Delivery address is required";
    }
    if (!String(form.get("idType") || "")) next.idType = "Select an ID type";
    if (form.get("acceptTerms") !== "on") next.acceptTerms = "You need to accept the terms";
    if (form.get("acceptAge") !== "on") next.acceptAge = "You need to confirm you are 18 or older";
    return next;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const nextErrors = collectErrors(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    const dateOfBirth = normalizeDob(String(form.get("dateOfBirth") || "")) || "";
    const payload = {
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      password: String(form.get("password") || ""),
      dateOfBirth,
      address: String(form.get("address") || ""),
      deliveryAddress: sameAsDelivery
        ? String(form.get("address") || "")
        : String(form.get("deliveryAddress") || ""),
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
        router.push(nextPath || `/account/agreement/${data.agreementNumber}`);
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
    <form onSubmit={onSubmit} noValidate className="space-y-8">
      <p className="text-sm text-[var(--muted)]">
        Fields marked <RequiredMark /> are required for your layby agreement.
      </p>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">Account</h2>
        <Field label="Full legal name" name="name" required autoComplete="name" error={errors.name} />
        <Field label="Email" name="email" type="email" required autoComplete="email" error={errors.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          hint="At least 8 characters"
          error={errors.password}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">Customer details</h2>
        <p className="text-sm text-[var(--muted)]">
          These details appear on your Smartlaybuy sale agreement (same fields as our layby contract).
        </p>
        <DobField error={errors.dateOfBirth} />
        <Field label="Address" name="address" required autoComplete="street-address" error={errors.address} />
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
          <Field label="Delivery address" name="deliveryAddress" required error={errors.deliveryAddress} />
        ) : (
          <input type="hidden" name="deliveryAddress" value="" />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Home phone" name="homePhone" type="tel" autoComplete="tel" />
          <Field
            label="Mobile"
            name="mobilePhone"
            type="tel"
            required
            autoComplete="tel"
            error={errors.mobilePhone}
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">Identification</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">
              ID type <RequiredMark />
            </span>
            <select
              name="idType"
              required
              aria-invalid={errors.idType ? true : undefined}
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
            {errors.idType ? <FieldError message={errors.idType} /> : null}
          </label>
          <Field label="ID number" name="idNumber" required error={errors.idNumber} />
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
            <Link href="/legal/terms" className="font-semibold text-[var(--accent)] underline">
              Terms and Conditions of Sale
            </Link>
            {" "}and{" "}
            <Link href="/legal/privacy" className="font-semibold text-[var(--accent)] underline">
              Privacy Policy
            </Link>
            , and consent to electronic notices. <RequiredMark />
          </span>
        </label>
        {errors.acceptTerms ? <FieldError message={errors.acceptTerms} /> : null}
        <label className="flex items-start gap-2">
          <input type="checkbox" name="acceptAge" required className="mt-1 size-4 accent-[var(--primary)]" />
          <span>I confirm I am at least 18 years of age, and the information I provided is true and correct. <RequiredMark /></span>
        </label>
        {errors.acceptAge ? <FieldError message={errors.acceptAge} /> : null}
      </section>

      {error ? <p className="note-error">{error}</p> : null}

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

function RequiredMark() {
  return (
    <span className="text-[var(--accent)]" aria-hidden="true">
      *
    </span>
  );
}

function FieldError({ message }: { message: string }) {
  return <span className="field-error">{message}</span>;
}

function DobField({ error }: { error?: string }) {
  const [value, setValue] = useState("");
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">
        Date of birth <RequiredMark />
      </span>
      <input
        name="dateOfBirth"
        type="text"
        inputMode="numeric"
        required
        autoComplete="bday"
        placeholder="dd/mm/yyyy"
        title="Date of birth in New Zealand format: dd/mm/yyyy"
        pattern="\d{2}/\d{2}/\d{4}"
        minLength={10}
        maxLength={10}
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(e) => setValue(maskDobInput(e.target.value))}
        className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
      />
      {error ? <FieldError message={error} /> : <span className="mt-1 block text-xs text-[var(--muted)]">New Zealand format: dd/mm/yyyy</span>}
    </label>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  autoComplete,
  hint,
  error,
  minLength,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  hint?: string;
  error?: string;
  minLength?: number;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">
        {label} {required ? <RequiredMark /> : null}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-3 outline-none ring-[var(--primary)] focus:ring-2"
      />
      {error ? <FieldError message={error} /> : hint ? <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span> : null}
    </label>
  );
}
