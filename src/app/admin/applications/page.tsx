import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdminUser } from "@/lib/agreement-access";
import { shortHash } from "@/lib/agreement-hash";
import { prisma } from "@/lib/db";
import { money } from "@/lib/money";
import { nzDateTime } from "@/lib/nz-time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Laybuy applications",
  description: "Admin list of immutable laybuy applications.",
};

export default async function AdminApplicationsPage() {
  const admin = await requireAdminUser();
  if (!admin.ok && admin.reason === "unauthenticated") {
    redirect("/login?next=/admin/applications");
  }
  if (!admin.ok) notFound();

  const applications = await prisma.laybuyApplication.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      contract: {
        select: {
          orderNumber: true,
          status: true,
          totalCents: true,
          weeklyCents: true,
        },
      },
    },
  });

  return (
    <div className="page-wrap">
      <p className="page-kicker">Admin</p>
      <h1>Laybuy applications</h1>
      <p className="page-lead">Immutable checkout records. Customer emails and PDFs mask ID numbers to the last 4 characters.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href="/api/admin/applications/export"
          className="inline-flex h-10 items-center rounded-full bg-[var(--primary)] px-4 text-sm font-semibold text-white"
        >
          Export CSV
        </a>
      </div>

      {applications.length === 0 ? (
        <p className="mt-8 text-sm text-[var(--muted)]">No laybuy applications yet.</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-[var(--line)]">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--surface)] text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-3 py-2">Order</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Total</th>
                <th className="px-3 py-2">Weekly</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Accepted</th>
                <th className="px-3 py-2">Terms</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Hash</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((row) => (
                <tr key={row.id} className="border-t border-[var(--line)]">
                  <td className="px-3 py-2 font-mono">{row.contract.orderNumber}</td>
                  <td className="px-3 py-2">{row.fullName}</td>
                  <td className="px-3 py-2">{row.email}</td>
                  <td className="px-3 py-2">{money(row.contract.totalCents)}</td>
                  <td className="px-3 py-2">{money(row.contract.weeklyCents)}</td>
                  <td className="px-3 py-2">{row.contract.status}</td>
                  <td className="px-3 py-2">{nzDateTime(row.termsAcceptedAt)}</td>
                  <td className="px-3 py-2">{row.termsVersion}</td>
                  <td className="px-3 py-2">
                    C:{row.customerEmailStatus} / M:{row.merchantEmailStatus}
                  </td>
                  <td className="px-3 py-2 font-mono">{shortHash(row.contentHash)}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-1">
                      <Link href={`/admin/applications/${row.contract.orderNumber}`} className="text-[var(--accent)] hover:underline">
                        View
                      </Link>
                      <a href={`/api/admin/applications/${row.contract.orderNumber}/pdf`} className="text-[var(--accent)] hover:underline">
                        PDF
                      </a>
                      <Link
                        href={`/admin/applications/${row.contract.orderNumber}/statement`}
                        className="text-[var(--accent)] hover:underline"
                      >
                        s 36D statement
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
