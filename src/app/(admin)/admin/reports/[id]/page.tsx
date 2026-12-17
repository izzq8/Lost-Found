import { getAdminReport } from "@/features/reports/server/admin-report-detail.query";
import { requireAdmin } from "@/server/auth/guard";
import { notFound } from "next/navigation";
import { AdminReportDetail } from "@/features/reports/components/admin/admin-report-detail";

export default async function AdminReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, profile } = await requireAdmin();
  const { id } = await params;

  const report = await getAdminReport(id);

  if (!report) return notFound();

  return <AdminReportDetail report={report} viewerId={user.id} viewerRole={profile.role} viewerName={profile.name} />;
}
