import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";
import { reportSummary } from "@/features/reports/server/history.select";

export async function getMyReports(userId: string) {
  const reports = await prisma.report.findMany({
    where: { reporterId: userId },
    orderBy: { createdAt: "desc" },
    select: reportSummary,
  });
  return signPhotos(reports);
}
