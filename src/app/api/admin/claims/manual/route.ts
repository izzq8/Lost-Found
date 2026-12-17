import { getManualClaimOptions } from "@/features/claims/server/admin-claim-detail.query";
import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createManualClaim } from "@/features/claims/server/admin-claims.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(createManualClaim(form));
}, 201);

export const GET = endpoint("admin", async () => {
  return getManualClaimOptions();
});
