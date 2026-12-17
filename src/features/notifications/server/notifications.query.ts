import "server-only";
import { prisma } from "@/server/database/client";

export function countUnreadNotifications(userId: string) {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function getNotifications(userId: string, limit = 100) {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  const serialized = notifications.map((n) => ({
    id: n.id,
    type: n.type,
    message: n.message,
    data: n.data as Record<string, string> | null,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  }));
  return serialized;
}
