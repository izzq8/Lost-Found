import { submit } from "@/lib/http/client";

export function createAdminAccount(form: FormData) {
  return submit("/api/admin/users", "POST", form);
}

export function adminDeleteUser(id: string) {
  return submit(`/api/admin/users/${id}`, "DELETE");
}
