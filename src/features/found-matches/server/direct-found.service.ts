import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";

/**
 * Admin langsung menandai barang LOST sebagai ditemukan dan melewati tahap PENDING serta APPROVED.
 * Buat FoundMatch berstatus ITEM_RECEIVED dan ubah laporan menjadi AWAITING_PICKUP.
 */
export async function adminDirectFoundMatch(
  reportId: string,
  handoverPhotoUrl: string
): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { id: true, type: true, status: true, reporterId: true, itemName: true },
  });

  if (!report) return { success: false, error: "Laporan tidak ditemukan." };
  if (report.type !== "LOST") return { success: false, error: "Fitur ini hanya untuk barang hilang." };
  if (report.status !== "VERIFIED") return { success: false, error: "Laporan harus berstatus VERIFIED." };
  if (!handoverPhotoUrl) return { success: false, error: "Foto dokumentasi wajib diunggah." };

  await prisma.$transaction(async (tx) => {
    // Buat FoundMatch langsung dengan status ITEM_RECEIVED karena barang sudah diterima admin.
    const newMatch = await tx.foundMatch.create({
      data: {
        reportId: report.id,
        finderId: user.id,
        description: `Ditemukan oleh admin: ${profile.name}`,
        status: "ITEM_RECEIVED",
        approvedAt: new Date(),
        itemReceivedAt: new Date(),
        handoverPhotoUrl,
      },
    });

    // Ubah status laporan menjadi AWAITING_PICKUP.
    await tx.report.update({
      where: { id: reportId, status: "VERIFIED", foundMatches: { none: { status: "APPROVED" } } },
      data: { status: "AWAITING_PICKUP" },
    });

    // Tolak semua FoundMatch yang berstatus PENDING.
    const pendingMatches = await tx.foundMatch.findMany({
      where: {
        reportId: report.id,
        id: { not: newMatch.id },
        status: "PENDING",
      },
      select: { id: true, finderId: true },
    });

    if (pendingMatches.length > 0) {
      await tx.foundMatch.updateMany({
        where: { id: { in: pendingMatches.map(m => m.id) } },
        data: {
          status: "REJECTED",
          rejectionReason: "Barang sudah ditemukan oleh pihak sekolah.",
        },
      });

      for (const fm of pendingMatches) {
        await tx.notification.create({
          data: {
            userId: fm.finderId,
            type: "FOUND_MATCH_REJECTED",
            message: `Laporan penemuan Anda untuk "${report.itemName}" ditolak. Barang sudah ditemukan oleh pihak sekolah.`,
            data: { foundMatchId: fm.id, reportId: report.id },
          },
        });
      }
    }

    // Beri tahu pemilik.
    await tx.notification.create({
      data: {
        userId: report.reporterId,
        type: "FOUND_MATCH_ITEM_RECEIVED",
        message: `Barang "${report.itemName}" Anda telah ditemukan oleh sekolah dan siap diambil di Front Office.`,
        data: { foundMatchId: newMatch.id, reportId: report.id },
      },
    });

    // Log audit
    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_ITEM_RECEIVED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: newMatch.id,
        detail: `Admin '${profile.name}' menemukan barang "${report.itemName}" secara langsung.`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}
