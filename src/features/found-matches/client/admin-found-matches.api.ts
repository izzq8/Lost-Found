import { submit } from "@/lib/http/client";

export function approveFoundMatch(id: string) {
  return submit(`/api/admin/found-matches/${id}/approve`, "POST");
}

export function rejectFoundMatch(id: string, reason: string) {
  return submit(`/api/admin/found-matches/${id}/reject`, "POST", { reason });
}

export function confirmItemReceived(id: string, handoverPhotoUrl: string) {
  return submit(`/api/admin/found-matches/${id}/receive`, "POST", { handoverPhotoUrl });
}

export function completeFoundMatch(id: string, pickupPhotoUrl: string) {
  return submit(`/api/admin/found-matches/${id}/complete`, "POST", { pickupPhotoUrl });
}

export function revokeFoundMatch(id: string, reason: string) {
  return submit(`/api/admin/found-matches/${id}/revoke`, "POST", { reason });
}
