import { getNotifications } from "@/features/notifications/server/notifications.query";
import { requireAuth } from "@/server/auth/guard";
import { PageHero } from "@/components/shared/page-hero";
import { BackButton } from "@/components/shared/back-button";
import { Bell } from "lucide-react";
import NotificationsClient from "@/features/notifications/components/user/notifications-client";

export const metadata = {
  title: "Notifikasi — LostFound SMKFN",
};

export default async function NotificationsPage() {
  const { user } = await requireAuth();

  const serialized = await getNotifications(user.id);

  const unreadCount = serialized.filter((n) => !n.isRead).length;

  return (
    <div className="flex flex-col gap-6">
      <BackButton
        fallbackHref="/dashboard"
        fallbackLabel="Kembali ke Dashboard"
      />
      <PageHero
        variant="default"
        icon={Bell}
        title="Notifikasi"
        subtitle="Riwayat semua notifikasi Anda"
        badge={unreadCount > 0 ? `${unreadCount} belum dibaca` : undefined}
      />
      <NotificationsClient notifications={serialized} />
    </div>
  );
}
