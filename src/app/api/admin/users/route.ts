import { getAdminUsersList } from "@/features/users/server/admin-users.query";
import { usersList } from "@/features/users/schemas/list.schema";
import { endpoint, mutation, query } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createAdminAccount } from "@/features/users/server/admin-accounts.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(createAdminAccount(form));
}, 201);

export const GET = endpoint("admin", async request => {
  return getAdminUsersList(usersList.parse(query(request)));
});
