import { getAnnouncements } from "@/features/announcements/server/announcements.query";
import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createAnnouncement } from "@/features/announcements/server/announcements.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(createAnnouncement(form));
}, 201);

export const GET = endpoint("admin", async () => {
  return getAnnouncements();
});
