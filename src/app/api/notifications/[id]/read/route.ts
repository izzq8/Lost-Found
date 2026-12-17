import { endpoint, mutation } from "@/server/http/endpoint";
import { markNotificationAsRead } from "@/features/notifications/server/notifications.service";

export const PATCH = endpoint("user", async (_request, { id }) => {
  return mutation(markNotificationAsRead(id));
});
