import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar } from "@/components/inventory/filter-bar";
import { InventoryTable } from "@/components/inventory/inventory-table";
import { ButtonLink, EmptyState, LoadingBlock, Skeleton } from "@/components/ui";
import { hasRole } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { hasActiveFilters, parseInventoryFilters } from "@/lib/inventory-filters";
import { getFormOptions, listInventory } from "@/server/applications";

export const metadata: Metadata = { title: "Inventory" };

export default function InventoryPage(props: PageProps<"/">) {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every application and software tool the company uses, who owns it, and its license capacity.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <LoadingBlock label="Loading applications" rows={6} />
          </div>
        }
      >
        <Inventory searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Inventory({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const user = await requireUser("/");
  const filters = parseInventoryFilters(await searchParams);
  const [{ rows, totalActive }, options] = await Promise.all([listInventory(user, filters), getFormOptions(user)]);
  const canEdit = hasRole(user.role, "EDITOR");
  const addButton = canEdit ? <ButtonLink href="/applications/new">Add application</ButtonLink> : null;

  if (totalActive === 0) {
    return (
      <EmptyState title="The inventory is empty" action={addButton}>
        {canEdit
          ? "Add the first application to start building the company’s inventory."
          : "No applications have been added yet. Editors can add applications; check back soon."}
      </EmptyState>
    );
  }

  const filtered = hasActiveFilters(filters);
  return (
    <div className="space-y-4">
      <FilterBar filters={filters} departments={options.departments} categories={options.categories} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-700" role="status" aria-live="polite">
          {filtered
            ? `${rows.length} of ${totalActive} application${totalActive === 1 ? "" : "s"} match your filters`
            : `${totalActive} application${totalActive === 1 ? "" : "s"}`}
        </p>
        {addButton}
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="No applications match your filters"
          action={
            <ButtonLink href="/" variant="secondary">
              Clear all filters
            </ButtonLink>
          }
        >
          Try a different search term, or remove a filter to widen the results. Retired applications are included;
          archived applications are not.
        </EmptyState>
      ) : (
        <InventoryTable rows={rows} filters={filters} />
      )}
    </div>
  );
}
