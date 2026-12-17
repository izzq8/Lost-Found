import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { rejectFoundMatch } from "@/features/found-matches/server/admin-found-matches.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { reason } = await json(request, z.object({
    reason: z.string().trim().min(5),
  }));
  return mutation(rejectFoundMatch(id, reason));
});
