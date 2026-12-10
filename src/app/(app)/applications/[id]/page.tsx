import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  ArchiveButton,
  ConfirmSeatsButton,
  CopyLinkButton,
  RestoreButton,
} from "@/components/application-actions";
import { SeatBreakdown } from "@/components/seat-display";
import { Alert, ButtonLink, Card, LoadingBlock, StatusBadge, Tag } from "@/components/ui";
import { hasRole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { LICENSE_LABELS, formatDate, formatDateTime } from "@/lib/labels";
import { getApplication } from "@/server/applications";

export const metadata: Metadata = { title: "Application details" };

const SAVED_MESSAGES: Record<string, string> = {
  created: "Application added to the inventory.",
  updated: "Changes saved.",
};

export default function ApplicationPage(props: PageProps<"/applications/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock label="Loading application" rows={6} />}>
      <ApplicationDetail params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ApplicationDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/applications/[id]">["params"];
  searchParams: PageProps<"/applications/[id]">["searchParams"];
}) {
  const { id } = await params;
  const user = await requireUser(`/applications/${id}`);
  const [app, query] = await Promise.all([getApplication(user, id), searchParams]);
  if (!app) notFound();

  const canEdit = hasRole(user.role, "EDITOR");
  const isAdmin = hasRole(user.role, "ADMIN");
  const archived = app.archivedAt !== null;
  const saved = typeof query.saved === "string" ? SAVED_MESSAGES[query.saved] : undefined;

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm">
        <Link href={archived && isAdmin ? "/admin/archived" : "/"} className="text-blue-700 hover:underline">
          ← {archived && isAdmin ? "Archived applications" : "All applications"}
        </Link>
      </nav>

      {saved && (
        <Alert tone="success" role="status">
          {saved}
        </Alert>
      )}

      {archived && (
        <Alert tone="warning" title="This application is archived">
          <p>
            Archived {formatDate(app.archivedAt)}
            {app.archivedBy && ` by ${app.archivedBy}`}. It is hidden from the inventory and cannot be edited until an
            admin restores it.
          </p>
          {isAdmin && (
            <div className="mt-3">
              <RestoreButton id={app.id} name={app.name} />
            </div>
          )}
        </Alert>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{app.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>by {app.vendor}</span>
            <StatusBadge status={app.status} />
            {archived && <Tag tone="red">Archived</Tag>}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <CopyLinkButton />
          {canEdit && !archived && (
            <ButtonLink href={`/applications/${app.id}/edit`}>Edit application</ButtonLink>
          )}
          {isAdmin && !archived && <ArchiveButton id={app.id} name={app.name} />}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2" aria-labelledby="overview-heading">
          <h2 id="overview-heading" className="text-base font-semibold">
            Overview
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{app.description}</p>
          <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            <Field label="Vendor">{app.vendor}</Field>
            <Field label="Website">
              {app.websiteUrl ? (
                <a
                  href={app.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-blue-700 hover:underline"
                >
                  {app.websiteUrl}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <span className="text-slate-500">Not recorded</span>
              )}
            </Field>
            <Field label="Category">
              <Link href={`/?category=${app.category.id}`} className="text-blue-700 hover:underline">
                {app.category.name}
              </Link>
            </Field>
            <Field label="Lifecycle status">
              <StatusBadge status={app.status} />
            </Field>
            <Field label="Owning department">
              <Link href={`/?department=${app.owningDepartment.id}`} className="text-blue-700 hover:underline">
                {app.owningDepartment.name}
              </Link>
            </Field>
            <Field label="Used by">
              <ul className="flex flex-wrap gap-1.5">
                {app.departments.map((d) => (
                  <li key={d.id}>
                    <Link href={`/?department=${d.id}`} className="hover:underline">
                      <Tag tone={d.id === app.owningDepartment.id ? "blue" : "slate"}>
                        {d.name}
                        {d.id === app.owningDepartment.id && " (owner)"}
                      </Tag>
                    </Link>
                  </li>
                ))}
              </ul>
            </Field>
          </dl>
        </Card>

        <Card className="p-5" aria-labelledby="record-heading">
          <h2 id="record-heading" className="text-base font-semibold">
            Record
          </h2>
          <dl className="mt-3 space-y-3 text-sm">
            <Field label="Last updated">
              {formatDateTime(app.updatedAt)}
              {app.updatedBy && <div className="text-xs text-slate-500">by {app.updatedBy}</div>}
            </Field>
            <Field label="Added">
              {formatDateTime(app.createdAt)}
              {app.createdBy && <div className="text-xs text-slate-500">by {app.createdBy}</div>}
            </Field>
            <Field label="Shareable link">
              <code className="break-all text-xs">/applications/{app.id}</code>
            </Field>
          </dl>
        </Card>
      </div>

      <Card className="p-5" aria-labelledby="seats-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="seats-heading" className="text-base font-semibold">
              Licenses and seats
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              License model: <strong className="text-slate-900">{LICENSE_LABELS[app.licenseModel]}</strong>
            </p>
          </div>
          {canEdit && !archived && app.licenseModel === "SEAT_BASED" && <ConfirmSeatsButton id={app.id} />}
        </div>
        <div className="mt-4">
          <SeatBreakdown summary={app.seats} confirmedAt={app.seatsConfirmedAt} confirmedBy={app.seatsConfirmedBy} />
        </div>
        {app.licenseModel === "SEAT_BASED" && (
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            Seat figures are maintained by hand as company-wide totals for this application. They are shared by all
            departments that use it, and “assigned” means seats allocated to people, not measured usage.
          </p>
        )}
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-slate-600">{label}</dt>
      <dd className="mt-0.5 text-slate-900">{children}</dd>
    </div>
  );
}
