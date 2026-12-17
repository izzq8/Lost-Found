"use client";

import useSWR from "swr";
import { useRealtimeRefresh } from "@/hooks/use-realtime-refresh";
import type { RealtimeRefreshOptions } from "@/lib/supabase/realtime";
import { request } from "@/lib/http/client";
import { unreadNotificationsUrl } from "./notifications.api";
import type { AdminNavigationCounts } from "@/server/navigation/snapshot.query";

export const NOTIFICATION_REFRESH_INTERVAL = 30_000;

function useNavigationCounts<T>(
  url: string,
  userId: string,
  initialCounts: T,
  tables: RealtimeRefreshOptions["tables"],
  onRefresh: () => void,
) {
  const { data, mutate } = useSWR(
    [url, userId] as const,
    ([endpoint]) => request<T>(endpoint),
    {
      fallbackData: initialCounts,
      refreshInterval: NOTIFICATION_REFRESH_INTERVAL,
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
      ...tables,
    ],
    refreshOnSubscribe: true,
    onEvent: () => {
      void mutate();
      onRefresh();
    },
  });

  return data ?? initialCounts;
}

export function useNotificationBadge(userId: string, initialCount: number, onRefresh: () => void) {
  return useNavigationCounts(unreadNotificationsUrl, userId, { unreadCount: initialCount }, [], onRefresh).unreadCount;
}

export function useAdminNotificationBadges(userId: string, initialCounts: AdminNavigationCounts, onRefresh: () => void) {
  return useNavigationCounts(
    "/api/admin/navigation",
    userId,
    initialCounts,
    ["reports", "claims", "found_matches"],
    onRefresh,
  );
}
