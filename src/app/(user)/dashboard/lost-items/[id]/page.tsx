import { getLostReport } from "@/features/reports/server/report-details.query";
import { requireAuth } from "@/server/auth/guard";
import { notFound } from "next/navigation";
import { LostItemDetail } from "@/features/reports/components/user/lost-item-detail";

export default async function LostItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, profile } = await requireAuth();
  const { id } = await params;

  const detail = await getLostReport(id, user, profile);
  if (!detail) return notFound();

  return <LostItemDetail detail={detail} viewerId={user.id} viewerRole={profile.role} viewerName={profile.name} />;
}
