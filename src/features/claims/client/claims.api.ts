import { submit } from "@/lib/http/client";

export function submitClaim(form: FormData) {
  return submit("/api/claims", "POST", form);
}

export function cancelClaim(id: string) {
  return submit(`/api/claims/${id}`, "DELETE");
}
