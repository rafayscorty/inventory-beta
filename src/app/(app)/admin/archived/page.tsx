import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RestoreButton } from "@/components/application-actions";
import { AccessDenied, EmptyState, LoadingBlock, PageHeader, StatusBadge } from "@/components/ui";
import { hasRole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/labels";
import { listArchived } from "@/server/applications";

export const metadata: Metadata = { title: "Archived applications" };

export default function ArchivedPage() {
  return (
    <>
      <PageHeader
        title="Archived applications"
        description="Archived applications are hidden from the standard inventory. Restore one to make it visible and editable again."
      />
      <Suspense fallback={<LoadingBlock label="Loading archived applications" />}>
        <Archived />
      </Suspense>
    </>
  );
}

async function Archived() {
  const user = await requireUser("/admin/archived");
  if (!hasRole(user.role, "ADMIN")) return <AccessDenied message="Only admins can view and restore archived applications." />;
  const rows = await listArchived(user);
  if (rows.length === 0) {
    return <EmptyState title="No archived applications">Applications you archive will appear here.</EmptyState>;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[48rem] text-sm">
        <caption className="sr-only">Archived applications</caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-700">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold">Application</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Category</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Owner</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Status</th>
            <th scope="col" className="px-4 py-2.5 font-semibold">Archived</th>
            <th scope="col" className="px-4 py-2.5 font-semibold"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.id} className="align-top">
              <td className="px-4 py-3">
                <Link href={`/applications/${row.id}`} className="font-medium text-blue-800 hover:underline">
                  {row.name}
                </Link>
                <div className="text-xs text-slate-600">{row.vendor}</div>
              </td>
              <td className="px-4 py-3">{row.category.name}</td>
              <td className="px-4 py-3">{row.owningDepartment.name}</td>
              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
              <td className="px-4 py-3">
                {formatDate(row.archivedAt)}
                {row.archivedBy && <div className="text-xs text-slate-500">by {row.archivedBy}</div>}
              </td>
              <td className="px-4 py-3 text-right">
                <RestoreButton id={row.id} name={row.name} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
