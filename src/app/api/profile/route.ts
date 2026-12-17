import { requireAuth } from "@/server/auth/guard";
import { endpoint } from "@/server/http/endpoint";

export const GET = endpoint("user", async () => {
  const { profile } = await requireAuth();
  const { id, name, email, jabatan, role } = profile;
  return { id, name, email, jabatan, role };
});
