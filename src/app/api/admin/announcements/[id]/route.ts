import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { deleteAnnouncement, updateAnnouncement } from "@/features/announcements/server/announcements.service";

export const PATCH = endpoint("admin", async (request, { id }) => {
  const form = await readForm(request);
  form.set("announcementId", id);
  return mutation(updateAnnouncement(form));
});

export const DELETE = endpoint("admin", async (_request, { id }) => {
  return mutation(deleteAnnouncement(id));
});
