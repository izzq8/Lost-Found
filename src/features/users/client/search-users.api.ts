import { request } from "@/lib/http/client";

export function searchUsersForProxy(query: string) {
  return request<{ id: string; name: string; email: string; jabatan: string }[]>(
    "/api/admin/users/search?q=" + encodeURIComponent(query),
  );
}
