import { submit } from "@/lib/http/client";

export function changePassword(currentPassword: string, newPassword: string) {
  return submit("/api/profile/password", "PATCH", { currentPassword, newPassword });
}
