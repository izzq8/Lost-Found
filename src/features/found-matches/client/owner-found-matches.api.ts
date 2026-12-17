import { submit } from "@/lib/http/client";

export function ownerApproveFoundMatch(id: string) {
  return submit(`/api/found-matches/${id}/approve`, "POST");
}

export function ownerRejectFoundMatch(id: string, reason: string) {
  return submit(`/api/found-matches/${id}/reject`, "POST", { reason });
}
