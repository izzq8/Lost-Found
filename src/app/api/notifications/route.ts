import { z } from "zod";
import { endpoint, query } from "@/server/http/endpoint";
import { countUnreadNotifications, getNotifications } from "@/features/notifications/server/notifications.query";
import { requireAuth } from "@/server/auth/guard";

export const GET = endpoint("user", async request => {
  const { user } = await requireAuth();
  const params = query(request);
  if (params.view === "unread-count") {
    return { unreadCount: await countUnreadNotifications(user.id) };
  }
  const limit = z.coerce.number().int().min(1).max(100).default(50).parse(params.limit);
  return getNotifications(user.id, limit);
});
