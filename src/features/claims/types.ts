import type { PaginatedResult } from "@/types/pagination";

export interface AdminClaimListItem {
  id: string;
  status: string;
  claimantName: string;
  claimantJabatan: string;
  itemName: string;
  category: string;
  imageUrl: string | null;
  categoryImageUrl: string | null;
  createdAt: string;
  handoverPhotoUrl: string | null;
}

export interface AdminClaimsResult extends PaginatedResult<AdminClaimListItem> {
  categories: { name: string }[];
  counts: Record<string, number>;
  filters: { q: string; status: string; categories: string[] };
}
