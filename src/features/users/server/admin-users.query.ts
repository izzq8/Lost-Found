import "server-only";
import type { AdminUsersResult } from "@/features/users/types";
import type { AccountStatus, Jabatan, Prisma, Role } from "@prisma/client";
import { prisma } from "@/server/database/client";
import { buildPaginationMeta } from "@/types/pagination";
import { ADMIN_LIST_PAGE_SIZE, parsePage, emptyToUndefined, type AdminListFilters } from "@/server/http/list";

export async function getAdminUsersList({
  page,
  q,
  status,
  role,
  jabatan,
  pageSize = ADMIN_LIST_PAGE_SIZE,
}: AdminListFilters): Promise<AdminUsersResult> {
  const currentPage = parsePage(page);
  const search = (q ?? "").trim();
  const selectedStatus = (emptyToUndefined(status) ?? "ACTIVE") as AccountStatus;
  const selectedRole = emptyToUndefined(role) as Role | undefined;
  const selectedJabatan = emptyToUndefined(jabatan) as Jabatan | undefined;

  const baseWhere: Prisma.ProfileWhereInput = {
    ...(selectedRole ? { role: selectedRole } : {}),
    ...(selectedJabatan ? { jabatan: selectedJabatan } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const where: Prisma.ProfileWhereInput = {
    ...baseWhere,
    status: selectedStatus,
  };

  const [totalItems, users, activeCount, inactiveCount] = await Promise.all([
    prisma.profile.count({ where }),
    prisma.profile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        jabatan: true,
        role: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.profile.count({ where: { ...baseWhere, status: "ACTIVE" } }),
    prisma.profile.count({ where: { ...baseWhere, status: "DEACTIVATED" } }),
  ]);

  return {
    items: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      jabatan: u.jabatan,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      avatarInitials: u.name.substring(0, 2).toUpperCase(),
    })),
    counts: { active: activeCount, inactive: inactiveCount },
    filters: {
      q: search,
      status: selectedStatus,
      role: selectedRole ?? "all",
      jabatan: selectedJabatan ?? "all",
    },
    pagination: buildPaginationMeta({ page: currentPage, pageSize, totalItems }),
  };
}
