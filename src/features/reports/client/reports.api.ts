import { submit } from "@/lib/http/client";

export function createReport(form: FormData) {
  return submit("/api/reports", "POST", form);
}

export function deleteReport(id: string) {
  return submit(`/api/reports/${id}`, "DELETE");
}

export function verifyReport(id: string, receivedPhotoUrl?: string) {
  return submit(`/api/admin/reports/${id}/verify`, "POST", { receivedPhotoUrl });
}

export function rejectReport(id: string, reason: string) {
  return submit(`/api/admin/reports/${id}/reject`, "POST", { reason });
}

export function resolveReport(id: string) {
  return submit(`/api/reports/${id}/resolve`, "POST");
}

export function editReport(id: string, form: FormData) {
  return submit(`/api/reports/${id}`, "PATCH", form);
}
