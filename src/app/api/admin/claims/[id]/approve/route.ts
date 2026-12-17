import { endpoint, mutation } from "@/server/http/endpoint";
import { approveClaim } from "@/features/claims/server/admin-claims.service";

export const POST = endpoint("admin", async (_request, { id }) => {
  return mutation(approveClaim(id));
});
