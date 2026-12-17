import "server-only";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";
import { HttpError } from "@/server/http/errors";

export async function markNotificationAsRead(id: string) {
  const { user } = await requireAuth();
  const { count } = await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { isRead: true },
  });
  if (!count) throw new HttpError(404, "Notifikasi tidak ditemukan.");
  return { success: true };
}

export async function markAllNotificationsAsRead() {
  const { user } = await requireAuth();
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });
  return { success: true };
}
