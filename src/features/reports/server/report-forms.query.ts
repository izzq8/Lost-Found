import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";

export async function getNewReportOptions(userId: string) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const [categories, dailyCount] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.report.count({
      where: {
        reporterId: userId,
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    }),
  ]);
  return { categories, dailyCount };
}

export async function getReportForEdit(id: string) {
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      category: true,
      images: true,
    },
  });
  return signPhotos(report);
}
