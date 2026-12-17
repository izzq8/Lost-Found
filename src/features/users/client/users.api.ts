import { submit } from "@/lib/http/client";

export function deactivateUser(id: string) {
  return submit(`/api/admin/users/${id}/deactivate`, "POST");
}

export function reactivateUser(id: string) {
  return submit(`/api/admin/users/${id}/activate`, "POST");
}
