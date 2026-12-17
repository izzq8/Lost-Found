import type { PaginatedResult } from "@/types/pagination";

export interface AdminReportListItem {
  id: string;
  type: string;
  status: string;
  itemName: string;
  category: string;
  categoryImageUrl: string | null;
  imageUrl: string | null;
  location: string;
  date: string;
  createdAt: string;
  reporterName: string;
  reporterJabatan: string;
  finderName: string | null;
  claimantName: string | null;
  handoverPhotoUrl: string | null;
  pickupPhotoUrl: string | null;
}

export interface AdminReportsResult
  extends PaginatedResult<AdminReportListItem> {
  categories: { name: string }[];
  counts: Record<string, number>;
  filters: { q: string; status: string; categories: string[]; types: string[] };
}
