import { getAdminFoundMatchesList } from "@/features/found-matches/server/admin-found-matches.query";
import { matchesList } from "@/features/found-matches/schemas/list.schema";
import { endpoint, query } from "@/server/http/endpoint";

export const GET = endpoint("admin", async request => {
  return getAdminFoundMatchesList(matchesList.parse(query(request)));
});
