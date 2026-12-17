import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { rejectClaim } from "@/features/claims/server/admin-claims.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { reason } = await json(request, z.object({
    reason: z.string().trim().min(5),
  }));
  return mutation(rejectClaim(id, reason));
});
