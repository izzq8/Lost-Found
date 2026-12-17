import { endpoint, query } from "@/server/http/endpoint";
import { getAdminClaimsList } from "@/features/claims/server/admin-claims.query";
import { claimsList } from "@/features/claims/schemas/list.schema";

export const GET = endpoint("admin", async request => {
  return getAdminClaimsList(claimsList.parse(query(request)));
});
