import { getMyReports } from "@/features/reports/server/my-reports.query";
import { requireAuth } from "@/server/auth/guard";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("user", async () => {
  const { user } = await requireAuth();
  return getMyReports(user.id);
});
