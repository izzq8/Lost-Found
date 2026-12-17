import { reportsList } from "@/features/reports/schemas/list.schema";
import { requireAdmin } from "@/server/auth/guard";
import AdminReportsClient from "@/features/reports/components/admin/admin-reports-client";
import { getAdminReportsList } from "@/features/reports/server/admin-reports.query";

export const metadata = { title: "Manajemen Laporan — LostFound SMKFN" };

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    category?: string;
    type?: string;
  }>;
}) {
  await requireAdmin();
  const parsed = reportsList.safeParse(await searchParams);
  const params = parsed.success ? parsed.data : {};

  const result = await getAdminReportsList(params);

  return <AdminReportsClient initial={result} />;
}
