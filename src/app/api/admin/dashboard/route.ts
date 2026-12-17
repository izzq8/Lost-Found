import { getAdminDashboard } from "@/features/statistics/server/dashboard.query";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("admin", async () => {
  return getAdminDashboard();
});
