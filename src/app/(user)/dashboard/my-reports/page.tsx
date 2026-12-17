import { getMyReports } from "@/features/reports/server/my-reports.query";
import { requireAuth } from "@/server/auth/guard";
import { MyReports } from "@/features/reports/components/user/my-reports";

export const metadata = {
  title: "Riwayat Laporan Saya — LostFound SMKFN",
  description: "Daftar semua laporan barang hilang dan ditemukan yang pernah Anda buat",
};

export default async function MyReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  const { user } = await requireAuth();
  const params = await searchParams;

  const reports = await getMyReports(user.id);

  return <MyReports reports={reports} success={params.success} />;
}
