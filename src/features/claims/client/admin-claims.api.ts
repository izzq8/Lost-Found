import { submit } from "@/lib/http/client";

export function approveClaim(id: string) {
  return submit(`/api/admin/claims/${id}/approve`, "POST");
}

export function rejectClaim(id: string, reason: string) {
  return submit(`/api/admin/claims/${id}/reject`, "POST", { reason });
}

export function completeClaim(id: string, handoverPhotoUrl: string) {
  return submit(`/api/admin/claims/${id}/complete`, "POST", { handoverPhotoUrl });
}

export function createManualClaim(form: FormData) {
  return submit("/api/admin/claims/manual", "POST", form);
}
