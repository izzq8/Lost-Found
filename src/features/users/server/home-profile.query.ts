import "server-only";
import { prisma } from "@/server/database/client";

export async function getHomeProfile(userId: string) {
  const profile = await prisma.profile.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  return profile;
}
