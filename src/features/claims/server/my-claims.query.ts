import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";
import { activity } from "@/features/reports/server/history.select";

export async function getMyClaims(userId: string) {
  const claims = await prisma.claim.findMany({
    where: { claimantId: userId },
    orderBy: { createdAt: "desc" },
    select: activity,
  });
  return signPhotos(claims.map(claim => ({
    ...claim,
    report: {
      ...claim.report,
      images: ["APPROVED", "COMPLETED"].includes(claim.status) ? claim.report.images : [],
    },
  })));
}
