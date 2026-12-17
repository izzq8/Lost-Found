import type { PaginatedResult } from "@/types/pagination";

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  jabatan: string;
  role: string;
  status: string;
  createdAt: string;
  avatarInitials: string;
}

export interface AdminUsersResult extends PaginatedResult<AdminUserListItem> {
  counts: { active: number; inactive: number };
  filters: { q: string; status: string; role: string; jabatan: string };
}
