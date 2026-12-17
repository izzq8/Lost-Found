import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";

export async function getAdminFoundMatch(id: string) {
  const match = await prisma.foundMatch.findUnique({
    where: { id },
    include: {
      finder: { select: { name: true, jabatan: true, email: true } },
      report: {
        select: {
          id: true,
          itemName: true,
          type: true,
          status: true,
          description: true,
          location: true,
          date: true,
          reporter: { select: { name: true, jabatan: true } },
          category: { select: { name: true, imageUrl: true } },
          images: { select: { url: true, fileName: true } },
        },
      },
      images: { select: { url: true, fileName: true } },
    },
  });
  return signPhotos(match);
}
