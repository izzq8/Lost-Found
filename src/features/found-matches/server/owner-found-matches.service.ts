import "server-only";
import { requireAuth } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";

// Persetujuan Found Match oleh pemilik

export async function ownerApproveFoundMatch(
  foundMatchId: string
): Promise<{ success: boolean; error?: string }> {
  const { user } = await requireAuth();

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { id: true, itemName: true, reporterId: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "PENDING")
    return { success: false, error: "Hanya found match PENDING yang dapat disetujui." };
  if (match.report.reporterId !== user.id)
    return { success: false, error: "Hanya pemilik barang yang dapat menyetujui." };

  await prisma.$transaction(async (tx) => {
    // Setujui FoundMatch ini.
    await tx.foundMatch.update({
      where: { id: foundMatchId, status: "PENDING", report: { status: "VERIFIED", foundMatches: { none: { status: { in: ["APPROVED", "ITEM_RECEIVED"] } } } } },
      data: { status: "APPROVED", approvedAt: new Date() },
    });

    // Tolak semua FoundMatch lain yang masih PENDING untuk laporan yang sama.
    const otherPendingMatches = await tx.foundMatch.findMany({
      where: {
        reportId: match.reportId,
        id: { not: foundMatchId },
        status: "PENDING",
      },
      select: { id: true, finderId: true },
    });

    await tx.foundMatch.updateMany({
      where: {
        reportId: match.reportId,
        id: { not: foundMatchId },
        status: "PENDING",
      },
      data: {
        status: "REJECTED",
        rejectionReason: "Pemilik barang telah menyetujui laporan penemuan lain.",
      },
    });

    // Beri tahu penemu yang pengajuannya ditolak.
    for (const rejected of otherPendingMatches) {
      await tx.notification.create({
        data: {
          userId: rejected.finderId,
          type: "FOUND_MATCH_REJECTED",
          message: `Laporan penemuan Anda untuk "${match.report.itemName}" ditolak. Alasan: Pemilik barang telah menyetujui laporan penemuan lain.`,
          data: { foundMatchId: rejected.id, reportId: match.reportId },
        },
      });
    }

    // Minta penemu menyerahkan barang ke Front Office.
    await tx.notification.create({
      data: {
        userId: match.finderId,
        type: "FOUND_MATCH_APPROVED",
        message: `Pemilik barang menyetujui penemuan Anda untuk "${match.report.itemName}". Silakan serahkan barang ke Front Office.`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Beri tahu admin.
    const admins = await tx.profile.findMany({
      where: { role: "ADMIN", status: "ACTIVE" },
      select: { id: true },
    });

    for (const admin of admins) {
      await tx.notification.create({
        data: {
          userId: admin.id,
          type: "FOUND_MATCH_APPROVED",
          message: `Pemilik barang menyetujui found match untuk "${match.report.itemName}". Menunggu penyerahan barang ke Front Office.`,
          data: { foundMatchId: match.id, reportId: match.reportId },
        },
      });
    }

    // Log audit
    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_APPROVED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Pemilik barang menyetujui laporan penemuan untuk "${match.report.itemName}".`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}

// Penolakan Found Match oleh pemilik

export async function ownerRejectFoundMatch(
  foundMatchId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  const { user } = await requireAuth();

  if (!reason || reason.trim().length < 5) {
    return { success: false, error: "Alasan penolakan wajib diisi (minimal 5 karakter)." };
  }

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { id: true, itemName: true, reporterId: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "PENDING")
    return { success: false, error: "Hanya found match PENDING yang dapat ditolak." };
  if (match.report.reporterId !== user.id)
    return { success: false, error: "Hanya pemilik barang yang dapat menolak." };

  await prisma.$transaction(async (tx) => {
    await tx.foundMatch.update({
      where: { id: foundMatchId, status: "PENDING" },
      data: { status: "REJECTED", rejectionReason: reason.trim() },
    });

    // Beri tahu penemu.
    await tx.notification.create({
      data: {
        userId: match.finderId,
        type: "FOUND_MATCH_REJECTED",
        message: `Pemilik barang menolak penemuan Anda untuk "${match.report.itemName}". Alasan: ${reason.trim()}`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Catat audit.
    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_REJECTED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Pemilik barang menolak laporan penemuan untuk "${match.report.itemName}". Alasan: ${reason.trim()}`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}
