import { buildTermsHtml } from "@/lib/contract-template";
import Link from "next/link";

export const metadata = {
  title: "Terms and Conditions of Sale",
};

export default function TermsPage() {
  const terms = `<!DOCTYPE html>
<html lang="en-NZ">
<head>
<meta charset="utf-8" />
<title>Terms and Conditions of Sale</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #12151c; font-size: 13px; line-height: 1.5; max-width: 800px; margin: 0 auto; padding: 24px; }
  h2 { font-size: 16px; margin: 0 0 12px; border-bottom: 1px solid #ccc; padding-bottom: 6px; }
  p { margin: 0 0 14px; }
</style>
</head>
<body>
${buildTermsHtml()}
</body>
</html>`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Terms and Conditions of Sale</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        These Terms apply to every Smartlaybuy agreement. Also included with your emailed customer agreement at signup.
      </p>
      <p className="mt-2 text-sm">
        <Link href="/legal/smartlaybuy-agreement" className="font-bold text-[var(--primary)] hover:underline">
          ← Full agreement preview
        </Link>
      </p>
      <div
        className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-white"
        dangerouslySetInnerHTML={{ __html: terms }}
      />
    </div>
  );
}
