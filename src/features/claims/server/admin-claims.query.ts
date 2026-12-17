import { signPhotos } from "@/server/storage/photos";
import "server-only";
import type { ClaimStatus, Prisma } from "@prisma/client";
import { prisma } from "@/server/database/client";
import { buildPaginationMeta } from "@/types/pagination";
import type { AdminClaimsResult } from "@/features/claims/types";
import { ADMIN_LIST_PAGE_SIZE, parsePage, parseCsv, emptyToUndefined, type AdminListFilters } from "@/server/http/list";

const CLAIM_STATUS_TABS = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "COMPLETED",
] as const satisfies readonly ClaimStatus[];

export async function getAdminClaimsList({
  page,
  q,
  status,
  category,
  pageSize = ADMIN_LIST_PAGE_SIZE,
}: AdminListFilters): Promise<AdminClaimsResult> {
  const currentPage = parsePage(page);
  const search = (q ?? "").trim();
  const selectedCategories = parseCsv(category);
  const selectedStatus = emptyToUndefined(status) as ClaimStatus | undefined;

  const baseWhere: Prisma.ClaimWhereInput = {
    ...(selectedCategories.length > 0
      ? { report: { category: { name: { in: selectedCategories } } } }
      : {}),
    ...(search
      ? {
          OR: [
            { claimant: { name: { contains: search, mode: "insensitive" } } },
            { report: { itemName: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const where: Prisma.ClaimWhereInput = {
    ...baseWhere,
    ...(selectedStatus ? { status: selectedStatus } : {}),
  };

  const [totalItems, claims, categories, allCount, ...statusCounts] =
    await Promise.all([
      prisma.claim.count({ where }),
      prisma.claim.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          status: true,
          createdAt: true,
          handoverPhotoUrl: true,
          claimant: { select: { name: true, jabatan: true } },
          report: {
            select: {
              itemName: true,
              category: { select: { name: true, imageUrl: true } },
              images: { take: 1, select: { url: true } },
            },
          },
        },
      }),
      prisma.category.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
      prisma.claim.count({ where: baseWhere }),
      ...CLAIM_STATUS_TABS.map((tabStatus) =>
        prisma.claim.count({ where: { ...baseWhere, status: tabStatus } })
      ),
    ]);

  return signPhotos({
    items: claims.map((c) => ({
      id: c.id,
      status: c.status,
      claimantName: c.claimant.name,
      claimantJabatan: c.claimant.jabatan,
      itemName: c.report.itemName,
      category: c.report.category.name,
      imageUrl: c.report.images[0]?.url ?? null,
      categoryImageUrl: c.report.category.imageUrl,
      createdAt: c.createdAt.toISOString(),
      handoverPhotoUrl: c.handoverPhotoUrl || null,
    })),
    categories,
    counts: Object.fromEntries([
      ["Semua", allCount],
      ...CLAIM_STATUS_TABS.map((tabStatus, index) => [tabStatus, statusCounts[index] ?? 0]),
    ]),
    filters: {
      q: search,
      status: selectedStatus ?? "Semua",
      categories: selectedCategories,
    },
    pagination: buildPaginationMeta({ page: currentPage, pageSize, totalItems }),
  });
}
