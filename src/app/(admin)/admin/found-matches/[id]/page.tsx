import { getAdminFoundMatch } from "@/features/found-matches/server/admin-found-match-detail.query";
import { requireAdmin } from "@/server/auth/guard";
import { notFound } from "next/navigation";
import { AdminFoundMatchDetail } from "@/features/found-matches/components/admin/admin-found-match-detail";

export const metadata = { title: "Detail Found Match — LostFound SMKFN" };

export default async function AdminFoundMatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const match = await getAdminFoundMatch(id);

  if (!match) return notFound();

  return <AdminFoundMatchDetail match={match} />;
}
