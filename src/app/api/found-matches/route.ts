import { getMyFoundMatches } from "@/features/found-matches/server/my-found-matches.query";
import { requireAuth } from "@/server/auth/guard";
import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { submitFoundMatch } from "@/features/found-matches/server/found-matches.service";

export const POST = endpoint("user", async (request) => {
  const form = await readForm(request);
  return mutation(submitFoundMatch(form));
}, 201);

export const GET = endpoint("user", async () => {
  const { user } = await requireAuth();
  return getMyFoundMatches(user.id);
});
