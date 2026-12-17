import { request, submit } from "@/lib/http/client";

export const unreadNotificationsUrl = "/api/notifications?view=unread-count";

export function markNotificationAsRead(id: string) {
  return submit(`/api/notifications/${id}/read`, "PATCH");
}

export function markAllNotificationsAsRead() {
  return submit("/api/notifications/read-all", "PATCH");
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
