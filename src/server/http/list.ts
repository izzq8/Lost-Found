import "server-only";

export const ADMIN_LIST_PAGE_SIZE = 25;

export function parsePage(page: string | number | undefined) {
  const parsed = Number(page ?? 1);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
}

export function parseCsv(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function emptyToUndefined(value: string | undefined) {
  const trimmed = (value ?? "").trim();
  if (!trimmed || trimmed === "all" || trimmed === "Semua") return undefined;
  return trimmed;
}

export interface AdminListFilters {
  page?: string | number;
  q?: string;
  status?: string;
  category?: string;
  type?: string;
  action?: string;
  role?: string;
  jabatan?: string;
  pageSize?: number;
}
