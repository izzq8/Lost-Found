import { endpoint, mutation } from "@/server/http/endpoint";
import { ownerApproveFoundMatch } from "@/features/found-matches/server/owner-found-matches.service";

export const POST = endpoint("user", async (_request, { id }) => {
  return mutation(ownerApproveFoundMatch(id));
});
