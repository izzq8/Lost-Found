import { getUserNavigationSnapshot } from "@/server/navigation/snapshot.query";
import { requireAuth } from "@/server/auth/guard";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("user", async () => {
  const { profile } = await requireAuth();
  return getUserNavigationSnapshot(profile);
});
