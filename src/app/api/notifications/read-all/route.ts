import { endpoint, mutation } from "@/server/http/endpoint";
import { markAllNotificationsAsRead } from "@/features/notifications/server/notifications.service";

export const PATCH = endpoint("user", async () => {
  return mutation(markAllNotificationsAsRead());
});
