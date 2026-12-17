import { getUserDashboard } from "@/features/statistics/server/dashboard.query";
import { requireAuth } from "@/server/auth/guard";
import { UserDashboard } from "@/features/statistics/components/user/user-dashboard";

export default async function DashboardPage() {
  const { user, profile } = await requireAuth();
  const stats = await getUserDashboard(user.id);

  return <UserDashboard stats={stats} viewerName={profile.name} />;
}
