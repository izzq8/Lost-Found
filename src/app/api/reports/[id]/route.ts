import { getReportDetail } from "@/features/reports/server/report-details.query";
import { requireAuth } from "@/server/auth/guard";
import { requireRecord } from "@/server/http/errors";
import { endpoint, mutation } from "@/server/http/endpoint";
import { deleteReport, editReport } from "@/features/reports/server/reports.service";
import { readForm } from "@/server/storage/forms";

export const DELETE = endpoint("user", async (_request, { id }) => {
  return mutation(deleteReport(id));
});

export const PATCH = endpoint("user", async (request, { id }) => {
  const form = await readForm(request);
  return mutation(editReport(id, form));
});

export const GET = endpoint("user", async (_request, { id }) => {
  const { user, profile } = await requireAuth();
  return requireRecord(await getReportDetail(id, user, profile));
});
