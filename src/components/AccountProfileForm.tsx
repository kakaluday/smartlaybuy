"use client";

import { FormEvent, useState } from "react";

type Profile = {
  name: string;
  email: string;
  address: string | null;
  deliveryAddress: string | null;
  homePhone: string | null;
  mobilePhone: string | null;
  dateOfBirth: string | null;
  idType: string | null;
  idNumber: string | null;
};

export function AccountProfileForm({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false);
  const [sameAsDelivery, setSameAsDelivery] = useState(
    !profile.deliveryAddress || profile.deliveryAddress === profile.address,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [values, setValues] = useState({
    name: profile.name,
    address: profile.address || "",
    deliveryAddress: profile.deliveryAddress || profile.address || "",
    homePhone: profile.homePhone || "",
    mobilePhone: profile.mobilePhone || "",
    dateOfBirth: profile.dateOfBirth || "",
    idType: profile.idType || "",
    idNumber: profile.idNumber || "",
  });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaved("");
    setLoading(true);

    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, sameAsDelivery }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save changes");
        return;
      }

      setValues({
        name: data.user.name,
        address: data.user.address,
        deliveryAddress: data.user.deliveryAddress,
        homePhone: data.user.homePhone,
        mobilePhone: data.user.mobilePhone,
        dateOfBirth: data.user.dateOfBirth || values.dateOfBirth,
        idType: data.user.idType || values.idType,
        idNumber: data.user.idNumber || values.idNumber,
      });
      setSaved("Contact details updated.");
      setEditing(false);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!editing) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight">Contact details</h2>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Edit
          </button>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Name" value={values.name} />
          <Detail label="Email" value={profile.email} />
          <Detail label="Mobile" value={values.mobilePhone || "—"} />
          <Detail label="Home phone" value={values.homePhone || "—"} />
          <Detail label="Address" value={values.address} className="sm:col-span-2" />
          <Detail label="Delivery address" value={values.deliveryAddress} className="sm:col-span-2" />
          {profile.dateOfBirth ? <Detail label="Date of birth" value={profile.dateOfBirth} /> : null}
          {profile.idType ? <Detail label="ID" value={`${profile.idType} · ${profile.idNumber || "—"}`} /> : null}
        </dl>
        {saved ? <p className="note-ok mt-4">{saved}</p> : null}
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight">Edit contact details</h2>
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setError("");
          }}
          className="text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
        >
          Cancel
        </button>
      </div>

      <div className="mt-4 space-y-4">
        <Field label="Full name" name="name" value={values.name} onChange={(v) => setValues((s) => ({ ...s, name: v }))} />
        <p className="text-sm text-[var(--muted)]">
          Email: <strong className="text-[var(--ink)]">{profile.email}</strong> (contact us to change)
        </p>
        <Field
          label="Address"
          name="address"
          value={values.address}
          onChange={(v) => setValues((s) => ({ ...s, address: v }))}
        />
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
          <Field
            label="Delivery address"
            name="deliveryAddress"
            value={values.deliveryAddress}
            onChange={(v) => setValues((s) => ({ ...s, deliveryAddress: v }))}
          />
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Home phone"
            name="homePhone"
            type="tel"
            value={values.homePhone}
            onChange={(v) => setValues((s) => ({ ...s, homePhone: v }))}
          />
          <Field
            label="Mobile"
            name="mobilePhone"
            type="tel"
            required
            value={values.mobilePhone}
            onChange={(v) => setValues((s) => ({ ...s, mobilePhone: v }))}
          />
        </div>
        {!profile.dateOfBirth ? (
          <Field
            label="Date of birth (dd/mm/yyyy)"
            name="dateOfBirth"
            value={values.dateOfBirth}
            onChange={(v) => setValues((s) => ({ ...s, dateOfBirth: v }))}
          />
        ) : null}
        {!profile.idType || !profile.idNumber ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="ID type"
              name="idType"
              value={values.idType}
              onChange={(v) => setValues((s) => ({ ...s, idType: v }))}
            />
            <Field
              label="ID number"
              name="idNumber"
              value={values.idNumber}
              onChange={(v) => setValues((s) => ({ ...s, idNumber: v }))}
            />
          </div>
        ) : null}
      </div>

      {error ? <p className="note-error mt-4">{error}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="mt-5 inline-flex h-11 items-center rounded-full bg-[var(--primary)] px-5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {loading ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function Detail({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="mt-0.5 font-medium text-[var(--ink)]">{value}</dd>
    </div>
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)] outline-none ring-[var(--accent)] focus:ring-2"
      />
    </label>
  );
}
