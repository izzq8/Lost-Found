import { getAnnouncements } from "@/features/announcements/server/announcements.query";
import { requireAdmin } from "@/server/auth/guard";
import { PageHero } from "@/components/shared/page-hero";
import { Megaphone } from "lucide-react";
import AnnouncementsClient from "@/features/announcements/components/admin/announcements-client";

export const metadata = {
  title: "Manajemen Pengumuman — LostFound SMKFN",
};

export default async function AnnouncementsPage() {
  await requireAdmin();

  const serialized = await getAnnouncements();

  const activeCount = serialized.filter((a) => a.status === "active").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHero
        variant="default"
        icon={Megaphone}
        title="Manajemen Pengumuman"
        subtitle="Kelola pengumuman yang tampil di dashboard pengguna"
        badge={`${activeCount} aktif`}
      />

      <AnnouncementsClient announcements={serialized} />
    </div>
  );
}
