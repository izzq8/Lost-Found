import { submit } from "@/lib/http/client";

export function createComment(form: FormData) {
  return submit("/api/comments", "POST", form);
}

export function deleteComment(id: string) {
  return submit(`/api/comments/${id}`, "DELETE");
}
