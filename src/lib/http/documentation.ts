import { submit } from "@/lib/http/client";

export function uploadDocumentationPhoto(form: FormData) {
  return submit("/api/uploads/documentation", "POST", form);
}
