import { getCategories } from "@/features/categories/server/categories.query";
import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createCategory } from "@/features/categories/server/categories.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(createCategory(form));
}, 201);

export const GET = endpoint("admin", async () => {
  return getCategories();
});
