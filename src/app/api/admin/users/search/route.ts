import { z } from "zod";
import { endpoint, query } from "@/server/http/endpoint";
import { searchUsersForProxy } from "@/features/users/server/search-users.query";

export const GET = endpoint("admin", async request => {
  return searchUsersForProxy(z.string().trim().min(1).parse(query(request).q));
});
