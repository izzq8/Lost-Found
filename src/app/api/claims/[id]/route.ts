import { endpoint, mutation } from "@/server/http/endpoint";
import { cancelClaim } from "@/features/claims/server/claims.service";

export const DELETE = endpoint("user", async (_request, { id }) => {
  return mutation(cancelClaim(id));
});
