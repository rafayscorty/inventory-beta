import type { Metadata } from "next";
import { TaxonomyPage } from "@/components/taxonomy-page";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return <TaxonomyPage kind="category" />;
}
