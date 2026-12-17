import { submit } from "@/lib/http/client";

export function adminDeleteReport(id: string) {
  return submit(`/api/admin/reports/${id}`, "DELETE");
}
