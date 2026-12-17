import { getNewReportOptions } from "@/features/reports/server/report-forms.query";
import { requireAuth } from "@/server/auth/guard";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("user", async () => {
  const { user } = await requireAuth();
  return getNewReportOptions(user.id);
});
