import { getAdminDashboard } from "@/features/statistics/server/dashboard.query";
import { requireAdmin } from "@/server/auth/guard";
import { AdminDashboard } from "@/features/statistics/components/admin/admin-dashboard";

export const metadata = { title: "Dashboard Admin — LostFound SMKFN" };

export default async function AdminDashboardPage() {
  const { profile } = await requireAdmin();

  // Pengambilan data
  const stats = await getAdminDashboard();

  return <AdminDashboard stats={stats} viewerName={profile.name} />;
}
