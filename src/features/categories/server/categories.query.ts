import "server-only";
import { prisma } from "@/server/database/client";

export async function getCategories() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { reports: true } },
    },
  });

  const serialized = categories.map((c) => ({
    id: c.id,
    name: c.name,
    imageUrl: c.imageUrl,
    reportCount: c._count.reports,
    createdAt: c.createdAt.toISOString(),
  }));
  return serialized;
}
