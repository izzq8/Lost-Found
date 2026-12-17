import { getAdminNavigationSnapshot } from "@/server/navigation/snapshot.query";
import { requireAdmin } from "@/server/auth/guard";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("admin", async () => {
  const { profile } = await requireAdmin();
  return getAdminNavigationSnapshot(profile);
});
