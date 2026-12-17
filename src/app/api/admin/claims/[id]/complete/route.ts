import { documentationUrl } from "@/server/storage/documentation";
import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { completeClaim } from "@/features/claims/server/admin-claims.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { handoverPhotoUrl } = await json(request, z.object({
    handoverPhotoUrl: documentationUrl("claim-handover", id),
  }));
  return mutation(completeClaim(id, handoverPhotoUrl));
});
