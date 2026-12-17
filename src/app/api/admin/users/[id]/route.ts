import { endpoint, mutation } from "@/server/http/endpoint";
import { adminDeleteUser } from "@/features/users/server/admin-accounts.service";

export const DELETE = endpoint("admin", async (_request, { id }) => {
  return mutation(adminDeleteUser(id));
});
