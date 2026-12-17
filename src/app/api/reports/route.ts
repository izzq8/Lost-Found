import { getPublicReportList } from "@/features/reports/server/public-report-list.query";
import { publicList } from "@/features/reports/schemas/list.schema";
import { endpoint, mutation, query } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createReport } from "@/features/reports/server/reports.service";

export const POST = endpoint("user", async (request) => {
  const form = await readForm(request);
  return mutation(createReport(form));
}, 201);

export const GET = endpoint("user", async request => {
  return getPublicReportList(publicList.parse(query(request)));
});
