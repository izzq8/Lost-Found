import { submit } from "@/lib/http/client";

export function createGuestReport(form: FormData) {
  return submit("/api/admin/reports/guest", "POST", form);
}
