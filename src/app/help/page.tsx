export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Help</h1>
      <div className="mt-8 space-y-4 text-[var(--muted)]">
        <details open className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
          <summary className="cursor-pointer font-semibold text-[var(--ink)]">How does FlexiLaybuy work?</summary>
          <p className="mt-2 text-sm">
            Pick your gadgets, choose a weekly amount from $20, and pay it off at your own pace. Your order ships as
            soon as the final payment clears.
          </p>
        </details>
        <details className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
          <summary className="cursor-pointer font-semibold text-[var(--ink)]">Do you run a credit check?</summary>
          <p className="mt-2 text-sm">No. FlexiLaybuy is layby, not credit.</p>
        </details>
        <details className="rounded-2xl border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
          <summary className="cursor-pointer font-semibold text-[var(--ink)]">Contact</summary>
          <p className="mt-2 text-sm">
            Phone <a href="tel:098898537">09 889 8537</a> · Email{" "}
            <a href="mailto:info@flexilaybuy.co.nz">info@flexilaybuy.co.nz</a>
          </p>
        </details>
      </div>
    </div>
  );
}
