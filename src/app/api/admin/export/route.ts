import { getFilteredReportsForExport } from "@/features/exports/server/export-reports.query";
import { exportFilters } from "@/features/exports/schemas/filters.schema";
import { endpoint, query } from "@/server/http/endpoint";

export const GET = endpoint("admin", async request => {
  return getFilteredReportsForExport(exportFilters.parse(query(request)));
});
