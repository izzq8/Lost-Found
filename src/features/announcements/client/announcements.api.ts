import { submit } from "@/lib/http/client";

export function createAnnouncement(form: FormData) {
  return submit("/api/admin/announcements", "POST", form);
}

export function updateAnnouncement(form: FormData) {
  const id = String(form.get("announcementId"));
  return submit(`/api/admin/announcements/${id}`, "PATCH", form);
}

export function deleteAnnouncement(id: string) {
  return submit(`/api/admin/announcements/${id}`, "DELETE");
}
