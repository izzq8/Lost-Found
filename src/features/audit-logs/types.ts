import type { PaginatedResult } from "@/types/pagination";

export interface AdminAuditLogListItem {
  id: string;
  action: string;
  actorName: string;
  actorJabatan: string | null;
  targetType: string;
  targetId: string | null;
  detail: string;
  createdAt: string;
}

export interface AdminAuditLogsResult
  extends PaginatedResult<AdminAuditLogListItem> {
  actions: { action: string; count: number }[];
  filters: { q: string; actions: string[] };
}
