import { endpoint, mutation } from "@/server/http/endpoint";
import { resolveReport } from "@/features/reports/server/reports.service";

export const POST = endpoint("user", async (_request, { id }) => {
  return mutation(resolveReport(id));
});
