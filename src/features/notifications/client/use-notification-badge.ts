"use client";

import useSWR from "swr";
import { useRealtimeRefresh } from "@/hooks/use-realtime-refresh";
import { request } from "@/lib/http/client";
import { unreadNotificationsUrl } from "./notifications.api";

export function useNotificationBadge(userId: string, initialCount: number, refreshLayout: () => void) {
  const { data, mutate } = useSWR(
    [unreadNotificationsUrl, userId] as const,
    ([url]) => request<{ unreadCount: number }>(url),
    {
      fallbackData: { unreadCount: initialCount },
      refreshInterval: 30_000,
      refreshWhenHidden: false,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    }
  );

  const filter = `user_id=eq.${userId}`;
  useRealtimeRefresh({
    tables: [
      { table: "notifications", event: "INSERT", filter },
      { table: "notifications", event: "UPDATE", filter },
    ],
    onEvent: () => {
      void mutate();
      refreshLayout();
    },
  });

  return data?.unreadCount ?? initialCount;
}
