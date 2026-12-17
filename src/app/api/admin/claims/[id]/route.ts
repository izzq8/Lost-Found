import { getAdminClaim } from "@/features/claims/server/admin-claim-detail.query";
import { requireRecord } from "@/server/http/errors";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("admin", async (_request, { id }) => {
  return requireRecord(await getAdminClaim(id));
});
