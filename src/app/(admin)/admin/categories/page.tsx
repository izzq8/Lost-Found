import { getCategories } from "@/features/categories/server/categories.query";
import { requireAdmin } from "@/server/auth/guard";
import CategoriesClient from "@/features/categories/components/admin/categories-client";

export const metadata = { title: "Manajemen Kategori — LostFound SMKFN" };

export default async function AdminCategoriesPage() {
  await requireAdmin();

  const serialized = await getCategories();

  return <CategoriesClient categories={serialized} />;
}
