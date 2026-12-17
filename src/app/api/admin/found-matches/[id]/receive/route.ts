import { documentationUrl } from "@/server/storage/documentation";
import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { confirmItemReceived } from "@/features/found-matches/server/admin-found-matches.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { handoverPhotoUrl } = await json(request, z.object({
    handoverPhotoUrl: documentationUrl("handover", id),
  }));
  return mutation(confirmItemReceived(id, handoverPhotoUrl));
});
