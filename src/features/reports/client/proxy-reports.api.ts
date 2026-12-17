import { submit } from "@/lib/http/client";

export function createProxyReport(form: FormData) {
  return submit("/api/admin/reports/proxy", "POST", form);
}
