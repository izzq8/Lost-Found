import { request } from "@/lib/http/client";
import type { ReportRow } from "@/features/exports/types";

export function getFilteredReportsForExport(filters: Record<string, string>) {
  return request<ReportRow[]>("/api/admin/export?" + new URLSearchParams(filters));
}
