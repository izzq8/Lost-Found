import { getMyClaims } from "@/features/claims/server/my-claims.query";
import { requireAuth } from "@/server/auth/guard";
import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { submitClaim } from "@/features/claims/server/claims.service";

export const POST = endpoint("user", async (request) => {
  const form = await readForm(request);
  return mutation(submitClaim(form));
}, 201);

export const GET = endpoint("user", async () => {
  const { user } = await requireAuth();
  return getMyClaims(user.id);
});
