import "server-only";
import type { AdminAuditLogsResult } from "@/features/audit-logs/types";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/database/client";
import { buildPaginationMeta } from "@/types/pagination";
import { ADMIN_LIST_PAGE_SIZE, parsePage, parseCsv, type AdminListFilters } from "@/server/http/list";

export async function getAdminAuditLogsList({
  page,
  q,
  action,
  pageSize = ADMIN_LIST_PAGE_SIZE,
}: AdminListFilters): Promise<AdminAuditLogsResult> {
  const currentPage = parsePage(page);
  const search = (q ?? "").trim();
  const selectedActions = parseCsv(action);

  const baseWhere: Prisma.AuditLogWhereInput = search
    ? {
        OR: [
          { detail: { contains: search, mode: "insensitive" } },
          { action: { contains: search, mode: "insensitive" } },
          { targetType: { contains: search, mode: "insensitive" } },
          { actor: { is: { name: { contains: search, mode: "insensitive" } } } },
        ],
      }
    : {};
  const where: Prisma.AuditLogWhereInput = {
    ...baseWhere,
    ...(selectedActions.length > 0 ? { action: { in: selectedActions } } : {}),
  };

  const [totalItems, logs, actionGroups] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        detail: true,
        createdAt: true,
        actor: { select: { name: true, jabatan: true } },
      },
    }),
    prisma.auditLog.groupBy({
      by: ["action"],
      _count: { _all: true },
      orderBy: { action: "asc" },
    }),
  ]);

  return {
    items: logs.map((log) => ({
      id: log.id,
      action: log.action,
      actorName: log.actor?.name ?? "Sistem",
      actorJabatan: log.actor?.jabatan ?? null,
      targetType: log.targetType,
      targetId: log.targetId,
      detail: log.detail,
      createdAt: log.createdAt.toISOString(),
    })),
    actions: actionGroups.map((group) => ({
      action: group.action,
      count: group._count._all,
    })),
    filters: {
      q: search,
      actions: selectedActions,
    },
    pagination: buildPaginationMeta({ page: currentPage, pageSize, totalItems }),
  };
}
