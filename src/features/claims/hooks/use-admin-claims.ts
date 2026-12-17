"use client";

import { useApiList } from "@/hooks/use-api-list";
import { useRealtimeRefresh } from "@/hooks/use-realtime-refresh";
import type { AdminClaimsResult } from "@/features/claims/types";

export function useAdminClaims(initial: AdminClaimsResult) {
  const list = useApiList("/api/admin/claims", initial);
  useRealtimeRefresh({
    tables: ["claims"],
    onEvent: () => void list.retry(),
    debounceMs: 1500,
  });
  return list;
}
