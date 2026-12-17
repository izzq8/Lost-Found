import { signPhotos } from "@/server/storage/photos";
import "server-only";
import { prisma } from "@/server/database/client";

export async function getAdminClaim(id: string) {
  const claim = await prisma.claim.findUnique({
    where: { id },
    include: {
      claimant: { select: { id: true, name: true, jabatan: true, email: true } },
      report: {
        include: {
          category: true,
          reporter: { select: { name: true } },
          images: true,
        },
      },
      images: true,
      comments: {
        include: {
          author: { select: { name: true, jabatan: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  return signPhotos(claim);
}

export async function getManualClaimOptions() {
  // Ambil laporan yang bisa diklaim (VERIFIED, belum CLAIMED)
  const reports = await prisma.report.findMany({
    where: { status: "VERIFIED" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      itemName: true,
      location: true,
      category: { select: { name: true } },
      date: true,
    },
  });

  const serializedReports = reports.map((r) => ({
    id: r.id,
    type: r.type,
    itemName: r.itemName,
    location: r.location,
    categoryName: r.category.name,
    date: r.date.toISOString().split("T")[0],
  }));

  // Ambil daftar pengguna terdaftar untuk pilihan pengambil.
  const users = await prisma.profile.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, jabatan: true },
  });
  return { serializedReports, users };
}
