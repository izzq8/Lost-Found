import "server-only";
import { prisma } from "@/server/database/client";

export async function getActiveMatch(id: string) {
  const activeFoundMatch = await prisma.foundMatch.findFirst({
    where: {
      reportId: id,
      status: { in: ["PENDING", "APPROVED", "ITEM_RECEIVED"] },
    },
  });
  return activeFoundMatch;
}
