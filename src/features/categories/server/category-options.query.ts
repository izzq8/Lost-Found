import "server-only";
import { prisma } from "@/server/database/client";

export async function getCategoryOptions() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return categories;
}
