import { documentationUrl } from "@/server/storage/documentation";
import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { completeFoundMatch } from "@/features/found-matches/server/admin-found-matches.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { pickupPhotoUrl } = await json(request, z.object({
    pickupPhotoUrl: documentationUrl("pickup", id),
  }));
  return mutation(completeFoundMatch(id, pickupPhotoUrl));
});
