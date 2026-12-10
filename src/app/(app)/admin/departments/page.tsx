import type { Metadata } from "next";
import { TaxonomyPage } from "@/components/taxonomy-page";

export const metadata: Metadata = { title: "Departments" };

export default function DepartmentsPage() {
  return <TaxonomyPage kind="department" />;
}
