import type { Metadata } from "next";
import Link from "next/link";
import { getSupplierDetails } from "@/lib/supplier";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Smart Laybuy Limited collects, uses, and stores personal information under the Privacy Act 2020.",
};

export default function PrivacyPage() {
  const supplier = getSupplierDetails();
  return (
    <div className="page-wrap">
      <p className="page-kicker">Legal</p>
      <h1>Privacy Policy</h1>
      <p className="page-lead">
        Smart Laybuy Limited collects personal information to open accounts, run laybuy agreements, and meet tax and
        consumer-law record duties. This notice follows the Privacy Act 2020.
      </p>

      <div className="legal-doc mt-8 space-y-5 rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-6">
        <section>
          <h2>Who we are</h2>
          <p>
            {supplier.legalName} (trading as {supplier.tradingAs}), {supplier.streetAddress}. Phone {supplier.phone}.
            Email {supplier.email}. GST: {supplier.gst}.
          </p>
        </section>
        <section>
          <h2>What we collect</h2>
          <p>At signup we collect your name, email, password, date of birth, address, delivery address, home phone, mobile phone, ID type, and ID number, plus confirmation that you are 18+ and accept the Terms.</p>
          <p>
            At laybuy checkout we copy those account details onto an immutable application record, together with the
            goods, prices, weekly schedule, Terms version, consent wording, acceptance time, IP address, and browser
            user-agent.
          </p>
          <p>Buy Now guest checkout collects the name and email you enter for that one-time payment.</p>
        </section>
        <section>
          <h2>Why we collect it</h2>
          <p>
            We use this information to create your account, prepare and perform the layby sale agreement, process
            payments, deliver goods, send the agreement and receipts, prevent fraud, and meet legal duties under the
            Fair Trading Act 1986 and Tax Administration Act 1994.
          </p>
        </section>
        <section>
          <h2>Retention</h2>
          <p>
            Laybuy applications, agreements, payment records, and related tax records are kept for 7 years under Tax
            Administration Act 1994 s 22, or longer if a dispute or legal claim requires it. Account login details are
            kept while your account remains open.
          </p>
        </section>
        <section>
          <h2>Security</h2>
          <p>
            Access to full ID numbers is limited to the stored legal record and authorised administrators. Customer
            emails and PDFs show only the last 4 characters of an ID number. Sessions use HTTP-only cookies. Payment
            card data is handled by Airwallex, not stored on Smart Laybuy servers.
          </p>
        </section>
        <section>
          <h2>Access and correction</h2>
          <p>
            You may request access to, or correction of, personal information we hold about you by emailing{" "}
            <a href={`mailto:${supplier.email}`}>{supplier.email}</a>. You may also complain to the Privacy Commissioner
            if you are not satisfied with our response.
          </p>
        </section>
        <p>
          <Link href="/legal/terms" className="font-bold text-[var(--accent)] hover:underline">
            Terms and Conditions of Sale
          </Link>
        </p>
      </div>
    </div>
  );
}
