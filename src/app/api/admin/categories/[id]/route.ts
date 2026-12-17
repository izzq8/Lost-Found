import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { deleteCategory, updateCategory } from "@/features/categories/server/categories.service";

export const PATCH = endpoint("admin", async (request, { id }) => {
  const form = await readForm(request);
  form.set("categoryId", id);
  return mutation(updateCategory(form));
});

export const DELETE = endpoint("admin", async (_request, { id }) => {
  return mutation(deleteCategory(id));
});
