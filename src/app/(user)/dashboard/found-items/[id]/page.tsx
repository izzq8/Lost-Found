import { getFoundReport } from "@/features/reports/server/report-details.query";
import { requireAuth } from "@/server/auth/guard";
import { notFound } from "next/navigation";
import { FoundItemDetail } from "@/features/reports/components/user/found-item-detail";

export default async function FoundItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, profile } = await requireAuth();
  const { id } = await params;

  const detail = await getFoundReport(id, user, profile);
  if (!detail) return notFound();

  return <FoundItemDetail detail={detail} viewerId={user.id} viewerRole={profile.role} viewerName={profile.name} />;
}
