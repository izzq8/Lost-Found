import { request, submit } from "@/lib/http/client";
import { mutate } from "swr";

export const unreadNotificationsUrl = "/api/notifications?view=unread-count";

function refreshUnreadCounts() {
  return mutate((key) => Array.isArray(key) && key[0] === unreadNotificationsUrl);
}

export async function markNotificationAsRead(id: string) {
  const result = await submit(`/api/notifications/${id}/read`, "PATCH");
  if (result.success) void refreshUnreadCounts();
  return result;
}

export async function markAllNotificationsAsRead() {
  const result = await submit("/api/notifications/read-all", "PATCH");
  if (result.success) void refreshUnreadCounts();
  return result;
}

export function getRecentNotifications(limit = 5) {
  return request<{
    id: string;
    type: string;
    message: string;
    data: Record<string, string> | null;
    isRead: boolean;
    createdAt: string;
  }[]>("/api/notifications?limit=" + limit);
}
