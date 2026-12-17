import type { ApiError, ApiResponse } from "@/types/api";

export class RequestError extends Error {
  constructor(readonly status: number, readonly detail: ApiError) {
    super(detail.message);
  }
}

export async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...options });
  if (response.status === 401) {
    window.location.replace("/login?redirect=" + encodeURIComponent(location.pathname + location.search));
  }
  const result: ApiResponse<T> = await response.json();
  if (!result.success) throw new RequestError(response.status, result.error);
  return result.data;
}
