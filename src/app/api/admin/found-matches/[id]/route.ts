import { getAdminFoundMatch } from "@/features/found-matches/server/admin-found-match-detail.query";
import { requireRecord } from "@/server/http/errors";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("admin", async (_request, { id }) => {
  return requireRecord(await getAdminFoundMatch(id));
});
