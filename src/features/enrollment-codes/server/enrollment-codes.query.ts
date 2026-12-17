import "server-only";
import { prisma } from "@/server/database/client";

export async function getEnrollmentCodes() {
  const codes = await prisma.enrollmentCode.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      creator: { select: { name: true } },
    },
  });

  const serialized = codes.map((c) => ({
    id: c.id,
    code: c.code,
    type: c.type as string,
    status: c.status as string,
    usageCount: c.usageCount,
    creatorName: c.creator.name,
    expiredAt: c.expiredAt?.toISOString() || null,
    deactivatedAt: c.deactivatedAt?.toISOString() || null,
    createdAt: c.createdAt.toISOString(),
  }));
  return serialized;
}
