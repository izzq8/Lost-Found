import { matchesList } from "@/features/found-matches/schemas/list.schema";
import { requireAdmin } from "@/server/auth/guard";
import AdminFoundMatchesClient from "@/features/found-matches/components/admin/admin-found-matches-client";
import { getAdminFoundMatchesList } from "@/features/found-matches/server/admin-found-matches.query";

export const metadata = { title: "Manajemen Found Match - LostFound SMKFN" };

export default async function AdminFoundMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    category?: string;
  }>;
}) {
  await requireAdmin();
  const parsed = matchesList.safeParse(await searchParams);
  const params = parsed.success ? parsed.data : {};
  const result = await getAdminFoundMatchesList(params);

  return <AdminFoundMatchesClient initial={result} />;
}
