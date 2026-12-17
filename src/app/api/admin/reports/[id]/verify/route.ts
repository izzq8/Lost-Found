import { documentationUrl } from "@/server/storage/documentation";
import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { verifyReport } from "@/features/reports/server/reports.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { receivedPhotoUrl } = await json(request, z.object({
    receivedPhotoUrl: documentationUrl("received", id).optional(),
  }));
  return mutation(verifyReport(id, receivedPhotoUrl));
});
