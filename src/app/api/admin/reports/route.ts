import { getAdminReportsList } from "@/features/reports/server/admin-reports.query";
import { reportsList } from "@/features/reports/schemas/list.schema";
import { endpoint, query } from "@/server/http/endpoint";

export const GET = endpoint("admin", async request => {
  return getAdminReportsList(reportsList.parse(query(request)));
});
