import { endpoint, mutation } from "@/server/http/endpoint";
import { deactivateUser } from "@/features/users/server/users.service";

export const POST = endpoint("admin", async (_request, { id }) => {
  return mutation(deactivateUser(id));
});
