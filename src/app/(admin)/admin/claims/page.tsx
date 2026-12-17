import { claimsList } from "@/features/claims/schemas/list.schema";
import { requireAdmin } from "@/server/auth/guard";
import AdminClaimsClient from "@/features/claims/components/admin/admin-claims-client";
import { getAdminClaimsList } from "@/features/claims/server/admin-claims.query";

export const metadata = { title: "Manajemen Klaim — LostFound SMKFN" };

export default async function AdminClaimsPage({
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
  const parsed = claimsList.safeParse(await searchParams);
  const params = parsed.success ? parsed.data : {};

  const result = await getAdminClaimsList(params);

  return <AdminClaimsClient initial={result} />;
}
