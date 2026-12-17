"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import { getRecentNotifications, markAllNotificationsAsRead } from "./notifications.api";
import { NOTIFICATION_REFRESH_INTERVAL } from "./use-notification-badge";

export function useNotificationMenu(userId: string) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const { data, error, isValidating, mutate } = useSWR(
    ["notification-menu", userId],
    () => getRecentNotifications(8),
    {
      revalidateOnMount: false,
      revalidateOnFocus: open,
      revalidateOnReconnect: open,
      refreshInterval: open ? NOTIFICATION_REFRESH_INTERVAL : 0,
    },
  );

  const toggle = async (unreadCount: number) => {
    setOpen(!open);
    if (open) return;

    setOpenedAt(Date.now());
    const items = await mutate();
    if (items && (unreadCount > 0 || items.some(item => !item.isRead))) {
      if ((await markAllNotificationsAsRead()).success) void mutate();
    }
  };

  return {
    open,
    close,
    toggle,
    openedAt,
    items: data ?? [],
    error,
    loading: !data && isValidating,
    refresh: () => { if (open) void mutate(); },
  };
}
