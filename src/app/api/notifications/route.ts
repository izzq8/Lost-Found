import { z } from "zod";
import { endpoint, query } from "@/server/http/endpoint";
import { getNotifications } from "@/features/notifications/server/notifications.query";
import { requireAuth } from "@/server/auth/guard";

export const GET = endpoint("user", async request => {
  const limit = z.coerce.number().int().min(1).max(100).default(50).parse(query(request).limit);
  return getNotifications((await requireAuth()).user.id, limit);
});
