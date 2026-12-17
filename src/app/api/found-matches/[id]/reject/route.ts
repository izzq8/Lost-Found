import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { ownerRejectFoundMatch } from "@/features/found-matches/server/owner-found-matches.service";

export const POST = endpoint("user", async (request, { id }) => {
  const { reason } = await json(request, z.object({
    reason: z.string().trim().min(5),
  }));
  return mutation(ownerRejectFoundMatch(id, reason));
});
