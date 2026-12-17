import { getAdminReport } from "@/features/reports/server/admin-report-detail.query";
import { requireRecord } from "@/server/http/errors";
import { endpoint, mutation } from "@/server/http/endpoint";
import { adminDeleteReport } from "@/features/reports/server/delete-report.service";

export const DELETE = endpoint("admin", async (_request, { id }) => {
  return mutation(adminDeleteReport(id));
});

export const GET = endpoint("admin", async (_request, { id }) => {
  return requireRecord(await getAdminReport(id));
});
