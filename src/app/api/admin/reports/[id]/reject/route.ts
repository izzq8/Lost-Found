import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { rejectReport } from "@/features/reports/server/reports.service";

export const POST = endpoint("admin", async (request, { id }) => {
  const { reason } = await json(request, z.object({
    reason: z.string().trim().min(5),
  }));
  return mutation(rejectReport(id, reason));
});
