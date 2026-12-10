import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApplicationForm, EMPTY_VALUES } from "@/components/application-form";
import { AccessDenied, Alert, LoadingBlock } from "@/components/ui";
import { hasRole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getFormOptions } from "@/server/applications";

export const metadata: Metadata = { title: "Add application" };

export default function NewApplicationPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm">
        <Link href="/" className="text-blue-700 hover:underline">
          ← All applications
        </Link>
      </nav>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Add application</h1>
      <Suspense fallback={<LoadingBlock label="Loading form" rows={8} />}>
        <NewApplication />
      </Suspense>
    </div>
  );
}

async function NewApplication() {
  const user = await requireUser("/applications/new");
  if (!hasRole(user.role, "EDITOR")) {
    return <AccessDenied message="Only editors and admins can add applications." />;
  }
  const { departments, categories } = await getFormOptions(user);
  if (departments.length === 0 || categories.length === 0) {
    return (
      <Alert tone="warning" title="Set up departments and categories first">
        Every application needs a category and an owning department.{" "}
        {hasRole(user.role, "ADMIN") ? (
          <>
            Create them on the <Link href="/admin/departments" className="underline">Departments</Link> and{" "}
            <Link href="/admin/categories" className="underline">Categories</Link> pages.
          </>
        ) : (
          "Ask an inventory admin to create them."
        )}
      </Alert>
    );
  }
  return <ApplicationForm initialValues={EMPTY_VALUES} existing={null} departments={departments} categories={categories} />;
}
