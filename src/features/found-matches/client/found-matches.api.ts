import { submit } from "@/lib/http/client";

export function submitFoundMatch(form: FormData) {
  return submit("/api/found-matches", "POST", form);
}
