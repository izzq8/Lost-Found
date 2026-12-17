import { submit } from "@/lib/http/client";

export function createCategory(form: FormData) {
  return submit("/api/admin/categories", "POST", form);
}

export function updateCategory(form: FormData) {
  const id = String(form.get("categoryId"));
  return submit(`/api/admin/categories/${id}`, "PATCH", form);
}

export function deleteCategory(id: string) {
  return submit(`/api/admin/categories/${id}`, "DELETE");
}
