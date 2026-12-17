import { submit } from "@/lib/http/client";

export function adminDirectFoundMatch(id: string, handoverPhotoUrl: string) {
  return submit(`/api/admin/reports/${id}/direct-found`, "POST", { handoverPhotoUrl });
}
