import "server-only";
import { prisma } from "@/server/database/client";

export async function getClaimReport(reportId: string) {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { category: true },
  });
  return report;
}
