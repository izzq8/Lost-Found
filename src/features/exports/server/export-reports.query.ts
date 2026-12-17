import { signPhotos } from "@/server/storage/photos";
import type { Prisma, ReportStatus, ReportType } from "@prisma/client";
import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";

// Pengambilan laporan sesuai filter untuk ekspor

export async function getFilteredReportsForExport(filters: {
  dateFrom?: string;
  dateTo?: string;
  type?: string;
  status?: string;
}) {
  await requireAdmin();

  const where: Prisma.ReportWhereInput = {};

  if (filters.type && !["all", "Semua"].includes(filters.type)) {
    where.type = filters.type as ReportType;
  }
  if (filters.status && !["all", "Semua"].includes(filters.status)) {
    where.status = filters.status as ReportStatus;
  }
  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom);
    if (filters.dateTo) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const reports = await prisma.report.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      reporter: { select: { name: true, jabatan: true } },
      foundMatches: {
        where: { status: { in: ["APPROVED", "ITEM_RECEIVED", "COMPLETED"] } },
        include: { finder: { select: { name: true } } },
        take: 1,
      },
      claims: {
        where: { status: { in: ["APPROVED", "COMPLETED"] } },
        include: { claimant: { select: { name: true } } },
        take: 1,
      },
    },
    take: 1000,
  });

  return signPhotos(reports.map((r) => ({
    id: r.id,
    type: r.type,
    status: r.status,
    itemName: r.itemName,
    category: r.category.name,
    location: r.location,
    description: r.description || "-",
    reporterName: r.reporter.name,
    reporterJabatan: r.reporter.jabatan,
    finderName: r.foundMatches[0]?.finder?.name || "-",
    claimantName: r.claims[0]?.claimant?.name || "-",
    handoverPhotoUrl: r.foundMatches[0]?.handoverPhotoUrl || r.claims[0]?.handoverPhotoUrl || "-",
    pickupPhotoUrl: r.foundMatches[0]?.pickupPhotoUrl || "-",
    date: r.date.toISOString().split("T")[0],
    createdAt: r.createdAt.toISOString().split("T")[0],
    updatedAt: r.updatedAt.toISOString().split("T")[0],
  })));
}
