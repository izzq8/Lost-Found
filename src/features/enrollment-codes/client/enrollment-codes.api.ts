import { submit } from "@/lib/http/client";

export function generateEnrollmentCode(type: "SISWA" | "GURU") {
  return submit("/api/admin/enrollment", "POST", { type });
}

export function deactivateEnrollmentCode(id: string) {
  return submit(`/api/admin/enrollment/${id}/deactivate`, "POST");
}
