import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";

export async function getAdminReport(id: string) {
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      category: true,
      reporter: { select: { id: true, name: true, jabatan: true, email: true } },
      images: true,
      claims: {
        include: {
          claimant: { select: { name: true, jabatan: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      comments: {
        include: {
          author: { select: { name: true, jabatan: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      foundMatches: {
        where: { status: { in: ["PENDING", "APPROVED", "ITEM_RECEIVED", "COMPLETED"] } },
        include: { finder: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  return signPhotos(report);
}
