import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";

// Persetujuan Found Match

export async function approveFoundMatch(
  foundMatchId: string
): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { id: true, itemName: true, reporterId: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "PENDING")
    return { success: false, error: "Hanya found match PENDING yang dapat disetujui." };

  await prisma.$transaction(async (tx) => {
    // Ubah status FoundMatch ini menjadi APPROVED.
    await tx.foundMatch.update({
      where: { id: foundMatchId, status: "PENDING", report: { status: "VERIFIED", foundMatches: { none: { status: { in: ["APPROVED", "ITEM_RECEIVED"] } } } } },
      data: { status: "APPROVED", approvedAt: new Date() },
    });

    // Ambil FoundMatch lain yang masih PENDING sebelum ditolak untuk keperluan notifikasi.
    const otherPendingMatches = await tx.foundMatch.findMany({
      where: {
        reportId: match.reportId,
        id: { not: foundMatchId },
        status: "PENDING",
      },
      select: { id: true, finderId: true },
    });

    // Tolak semua FoundMatch lain yang masih PENDING untuk laporan yang sama.
    await tx.foundMatch.updateMany({
      where: {
        reportId: match.reportId,
        id: { not: foundMatchId },
        status: "PENDING",
      },
      data: {
        status: "REJECTED",
        rejectionReason: "Laporan penemuan lain untuk barang ini telah disetujui.",
      },
    });

    // Beri tahu setiap penemu yang pengajuannya ditolak otomatis.
    for (const rejected of otherPendingMatches) {
      await tx.notification.create({
        data: {
          userId: rejected.finderId,
          type: "FOUND_MATCH_REJECTED",
          message: `Laporan penemuan Anda untuk "${match.report.itemName}" ditolak. Alasan: Laporan penemuan lain telah disetujui.`,
          data: { foundMatchId: rejected.id, reportId: match.reportId },
        },
      });
    }

    // Minta penemu menyerahkan barang ke Front Office.
    await tx.notification.create({
      data: {
        userId: match.finderId,
        type: "FOUND_MATCH_APPROVED",
        message: `Laporan penemuan Anda untuk "${match.report.itemName}" disetujui. Silakan serahkan barang ke Front Office.`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Beri tahu pemilik bahwa barangnya ditemukan.
    await tx.notification.create({
      data: {
        userId: match.report.reporterId,
        type: "FOUND_MATCH_APPROVED",
        message: `Kabar baik! Barang "${match.report.itemName}" Anda telah ditemukan oleh seseorang.`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Log audit
    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_APPROVED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Admin '${profile.name}' menyetujui laporan penemuan untuk "${match.report.itemName}".`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}

// Penolakan Found Match

export async function rejectFoundMatch(
  foundMatchId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  if (!reason || reason.trim().length < 5) {
    return { success: false, error: "Alasan penolakan wajib diisi (minimal 5 karakter)." };
  }

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { itemName: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "PENDING")
    return { success: false, error: "Hanya found match PENDING yang dapat ditolak." };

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
        message: `Laporan penemuan Anda untuk "${match.report.itemName}" ditolak. Alasan: ${reason.trim()}`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_REJECTED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Admin '${profile.name}' menolak laporan penemuan untuk "${match.report.itemName}". Alasan: ${reason.trim()}`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}

// Konfirmasi penerimaan barang

export async function confirmItemReceived(
  foundMatchId: string,
  handoverPhotoUrl: string
): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  if (!handoverPhotoUrl) {
    return { success: false, error: "Foto penyerahan barang wajib diunggah." };
  }

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { id: true, itemName: true, reporterId: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "APPROVED")
    return { success: false, error: "Hanya found match APPROVED yang dapat dikonfirmasi." };

  await prisma.$transaction(async (tx) => {
    // Perbarui FoundMatch.
    await tx.foundMatch.update({
      where: { id: foundMatchId, status: "APPROVED" },
      data: {
        status: "ITEM_RECEIVED",
        itemReceivedAt: new Date(),
        handoverPhotoUrl,
      },
    });

    // Ubah status laporan menjadi AWAITING_PICKUP.
    await tx.report.update({
      where: { id: match.reportId, status: "VERIFIED" },
      data: { status: "AWAITING_PICKUP" },
    });

    // Beri tahu pemilik bahwa barang siap diambil.
    await tx.notification.create({
      data: {
        userId: match.report.reporterId,
        type: "FOUND_MATCH_ITEM_RECEIVED",
        message: `Barang "${match.report.itemName}" Anda siap diambil di Front Office.`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Kirim ucapan terima kasih kepada penemu.
    await tx.notification.create({
      data: {
        userId: match.finderId,
        type: "FOUND_MATCH_ITEM_RECEIVED",
        message: `Terima kasih! Barang "${match.report.itemName}" telah diterima oleh admin.`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_ITEM_RECEIVED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Admin '${profile.name}' mengonfirmasi penerimaan barang "${match.report.itemName}".`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}

// Penyelesaian Found Match

export async function completeFoundMatch(
  foundMatchId: string,
  pickupPhotoUrl: string
): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  if (!pickupPhotoUrl) {
    return { success: false, error: "Foto pengambilan barang wajib diunggah." };
  }

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { id: true, itemName: true, reporterId: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "ITEM_RECEIVED")
    return { success: false, error: "Hanya found match ITEM_RECEIVED yang dapat diselesaikan." };

  await prisma.$transaction(async (tx) => {
    // Selesaikan FoundMatch.
    await tx.foundMatch.update({
      where: { id: foundMatchId, status: "ITEM_RECEIVED" },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        pickupPhotoUrl,
      },
    });

    // Ubah status laporan menjadi CLAIMED.
    await tx.report.update({
      where: { id: match.reportId, status: "AWAITING_PICKUP" },
      data: { status: "CLAIMED" },
    });

    // Beri tahu pemilik.
    await tx.notification.create({
      data: {
        userId: match.report.reporterId,
        type: "FOUND_MATCH_COMPLETED",
        message: `Serah terima "${match.report.itemName}" telah selesai. Terima kasih!`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Beri tahu penemu.
    await tx.notification.create({
      data: {
        userId: match.finderId,
        type: "FOUND_MATCH_COMPLETED",
        message: `Barang "${match.report.itemName}" telah diserahkan ke pemiliknya. Terima kasih atas bantuan Anda!`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_COMPLETED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Admin '${profile.name}' menyelesaikan serah terima "${match.report.itemName}".`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}

// Pembatalan Found Match dan pemulihan status

export async function revokeFoundMatch(
  foundMatchId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  if (!reason || reason.trim().length < 5) {
    return { success: false, error: "Alasan revoke wajib diisi (minimal 5 karakter)." };
  }

  const match = await prisma.foundMatch.findUnique({
    where: { id: foundMatchId },
    include: {
      report: { select: { id: true, itemName: true, reporterId: true, status: true } },
    },
  });

  if (!match) return { success: false, error: "Found match tidak ditemukan." };
  if (match.status !== "APPROVED") {
    return { success: false, error: "Hanya found match APPROVED yang dapat di-revoke." };
  }

  await prisma.$transaction(async (tx) => {
    // Tolak FoundMatch ini.
    await tx.foundMatch.update({
      where: { id: foundMatchId, status: "APPROVED" },
      data: { status: "REJECTED", rejectionReason: reason.trim() },
    });

    // Kembalikan laporan ke status VERIFIED.
    await tx.report.update({
      where: { id: match.reportId, status: "VERIFIED" },
      data: { status: "VERIFIED" },
    });

    // Beri tahu penemu.
    await tx.notification.create({
      data: {
        userId: match.finderId,
        type: "FOUND_MATCH_REJECTED",
        message: `Laporan penemuan Anda untuk "${match.report.itemName}" dibatalkan oleh admin. Alasan: ${reason.trim()}`,
        data: { foundMatchId: match.id, reportId: match.reportId },
      },
    });

    // Beri tahu pemilik.
    await tx.notification.create({
      data: {
        userId: match.report.reporterId,
        type: "FOUND_MATCH_REJECTED",
        message: `Penemuan barang "${match.report.itemName}" dibatalkan. Laporan kembali aktif untuk pencarian.`,
        data: { reportId: match.reportId },
      },
    });

    // Kembalikan status FoundMatch yang sebelumnya ditolak otomatis menjadi PENDING.
    const autoRejectedMatches = await tx.foundMatch.findMany({
      where: {
        reportId: match.reportId,
        id: { not: foundMatchId },
        status: "REJECTED",
        rejectionReason: "Laporan penemuan lain untuk barang ini telah disetujui.",
      },
      select: { id: true, finderId: true },
    });

    if (autoRejectedMatches.length > 0) {
      await tx.foundMatch.updateMany({
        where: { id: { in: autoRejectedMatches.map(m => m.id) } },
        data: { status: "PENDING", rejectionReason: null },
      });

      // Beri tahu setiap penemu yang pengajuannya dipulihkan.
      for (const fm of autoRejectedMatches) {
        await tx.notification.create({
          data: {
            userId: fm.finderId,
            type: "FOUND_MATCH_PENDING",
            message: `Laporan penemuan Anda untuk "${match.report.itemName}" kembali aktif dan menunggu review admin.`,
            data: { reportId: match.reportId },
          },
        });
      }
    }

    // Catat audit.
    await tx.auditLog.create({
      data: {
        action: "FOUND_MATCH_REVOKED",
        actorId: user.id,
        targetType: "FoundMatch",
        targetId: foundMatchId,
        detail: `Admin '${profile.name}' me-revoke found match untuk "${match.report.itemName}". Alasan: ${reason.trim()}`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}
