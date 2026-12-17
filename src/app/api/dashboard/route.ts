import { getUserDashboard } from "@/features/statistics/server/dashboard.query";
import { requireAuth } from "@/server/auth/guard";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("user", async () => {
  const { user } = await requireAuth();
  return getUserDashboard(user.id);
});
