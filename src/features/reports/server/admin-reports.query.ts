import { signPhotos } from "@/server/storage/photos";
import "server-only";
import type { AdminReportsResult } from "@/features/reports/types";
import type { Prisma, ReportStatus, ReportType } from "@prisma/client";
import { prisma } from "@/server/database/client";
import { buildPaginationMeta } from "@/types/pagination";
import { ADMIN_LIST_PAGE_SIZE, parsePage, parseCsv, emptyToUndefined, type AdminListFilters } from "@/server/http/list";

const REPORT_STATUS_TABS = [
  "PENDING",
  "VERIFIED",
  "AWAITING_PICKUP",
  "CLAIMED",
  "REJECTED",
  "EXPIRED",
  "RESOLVED",
] as const satisfies readonly ReportStatus[];

export async function getAdminReportsList({
  page,
  q,
  status,
  category,
  type,
  pageSize = ADMIN_LIST_PAGE_SIZE,
}: AdminListFilters): Promise<AdminReportsResult> {
  const currentPage = parsePage(page);
  const search = (q ?? "").trim();
  const selectedCategories = parseCsv(category);
  const selectedTypes = parseCsv(type).filter((value): value is ReportType =>
    value === "LOST" || value === "FOUND"
  );
  const selectedStatus = emptyToUndefined(status) as ReportStatus | undefined;

  const baseWhere: Prisma.ReportWhereInput = {
    ...(selectedTypes.length > 0 ? { type: { in: selectedTypes } } : {}),
    ...(selectedCategories.length > 0
      ? { category: { name: { in: selectedCategories } } }
      : {}),
    ...(search
      ? {
          OR: [
            { itemName: { contains: search, mode: "insensitive" } },
            { reporter: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const where: Prisma.ReportWhereInput = {
    ...baseWhere,
    ...(selectedStatus ? { status: selectedStatus } : {}),
  };

  const [totalItems, reports, categories, allCount, ...statusCounts] =
    await Promise.all([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          type: true,
          status: true,
          itemName: true,
          location: true,
          date: true,
          createdAt: true,
          reporter: { select: { name: true, jabatan: true } },
          category: { select: { name: true, imageUrl: true } },
          images: { take: 1, select: { url: true } },
          foundMatches: {
            where: { status: { in: ["APPROVED", "ITEM_RECEIVED", "COMPLETED"] } },
            select: {
              finder: { select: { name: true } },
              handoverPhotoUrl: true,
              pickupPhotoUrl: true,
            },
            take: 1,
          },
          claims: {
            where: { status: { in: ["APPROVED", "COMPLETED"] } },
            select: {
              claimant: { select: { name: true } },
              handoverPhotoUrl: true,
            },
            take: 1,
          },
        },
      }),
      prisma.category.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
      prisma.report.count({ where: baseWhere }),
      ...REPORT_STATUS_TABS.map((tabStatus) =>
        prisma.report.count({ where: { ...baseWhere, status: tabStatus } })
      ),
    ]);

  return signPhotos({
    items: reports.map((r) => ({
      id: r.id,
      type: r.type,
      status: r.status,
      itemName: r.itemName,
      category: r.category.name,
      categoryImageUrl: r.category.imageUrl,
      imageUrl: r.images[0]?.url ?? null,
      location: r.location,
      date: r.date.toISOString(),
      createdAt: r.createdAt.toISOString(),
      reporterName: r.reporter.name,
      reporterJabatan: r.reporter.jabatan,
      finderName: r.foundMatches[0]?.finder?.name || null,
      claimantName: r.claims[0]?.claimant?.name || null,
      handoverPhotoUrl: r.foundMatches[0]?.handoverPhotoUrl || r.claims[0]?.handoverPhotoUrl || null,
      pickupPhotoUrl: r.foundMatches[0]?.pickupPhotoUrl || null,
    })),
    categories,
    counts: Object.fromEntries([
      ["Semua", allCount],
      ...REPORT_STATUS_TABS.map((tabStatus, index) => [tabStatus, statusCounts[index] ?? 0]),
    ]),
    filters: {
      q: search,
      status: selectedStatus ?? "Semua",
      categories: selectedCategories,
      types: selectedTypes,
    },
    pagination: buildPaginationMeta({ page: currentPage, pageSize, totalItems }),
  });
}
