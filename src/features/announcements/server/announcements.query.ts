import "server-only";
import { prisma } from "@/server/database/client";

export async function getAnnouncements() {
  const announcements = await prisma.announcement.findMany({
    orderBy: { publishAt: "desc" },
    include: { creator: { select: { name: true } } },
  });

  const now = new Date();
  const serialized = announcements.map((a) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    imageUrl: a.imageUrl,
    publishAt: a.publishAt.toISOString(),
    expiredAt: a.expiredAt.toISOString(),
    creatorName: a.creator.name,
    status:
      now < a.publishAt
        ? ("scheduled" as const)
        : now > a.expiredAt
          ? ("expired" as const)
          : ("active" as const),
    createdAt: a.createdAt.toISOString(),
  }));
  return serialized;
}
