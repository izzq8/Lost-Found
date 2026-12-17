import { endpoint, mutation } from "@/server/http/endpoint";
import { approveFoundMatch } from "@/features/found-matches/server/admin-found-matches.service";

export const POST = endpoint("admin", async (_request, { id }) => {
  return mutation(approveFoundMatch(id));
});
