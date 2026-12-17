import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";
import { activity } from "@/features/reports/server/history.select";

export async function getMyFoundMatches(userId: string) {
  const foundMatches = await prisma.foundMatch.findMany({
    where: { finderId: userId },
    orderBy: { createdAt: "desc" },
    select: {
      ...activity,
      images: { take: 1, select: { url: true } },
    },
  });
  return signPhotos(foundMatches);
}
