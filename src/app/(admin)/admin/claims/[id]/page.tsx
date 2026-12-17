import { getAdminClaim } from "@/features/claims/server/admin-claim-detail.query";
import { requireAdmin } from "@/server/auth/guard";
import { notFound } from "next/navigation";
import { AdminClaimDetail } from "@/features/claims/components/admin/admin-claim-detail";

export default async function AdminClaimDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, profile } = await requireAdmin();
  const { id } = await params;

  const claim = await getAdminClaim(id);

  if (!claim) return notFound();

  return <AdminClaimDetail claim={claim} viewerId={user.id} viewerRole={profile.role} viewerName={profile.name} />;
}
