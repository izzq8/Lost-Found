"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { subscribeToChanges, type RealtimeRefreshOptions } from "@/lib/supabase/realtime";

export function useRealtimeRefresh({
  tables,
  onEvent,
  debounceMs = 1000,
  notificationUserId,
  refreshOnSubscribe,
}: RealtimeRefreshOptions) {
  const onEventRef = useRef(onEvent);
  useEffect(() => { onEventRef.current = onEvent; }, [onEvent]);

  // Pertahankan langganan saat komponen membuat larik baru dengan isi yang sama.
  const subscriptionKey = JSON.stringify(tables);
  useEffect(() => subscribeToChanges(createClient(), {
    tables: JSON.parse(subscriptionKey),
    onEvent: () => onEventRef.current(),
    debounceMs,
    notificationUserId,
    refreshOnSubscribe,
  }), [subscriptionKey, debounceMs, notificationUserId, refreshOnSubscribe]);
}
