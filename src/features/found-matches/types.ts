import type { PaginatedResult } from "@/types/pagination";

export interface AdminFoundMatchListItem {
  id: string;
  status: string;
  finderName: string;
  finderJabatan: string;
  itemName: string;
  ownerName: string;
  category: string;
  reportImageUrl: string | null;
  matchImageUrl: string | null;
  categoryImageUrl: string | null;
  createdAt: string;
}

export interface AdminFoundMatchesResult
  extends PaginatedResult<AdminFoundMatchListItem> {
  categories: { name: string }[];
  counts: Record<string, number>;
  filters: { q: string; status: string; categories: string[] };
}
