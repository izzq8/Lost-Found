import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";
import { HttpError, conflict } from "@/server/http/errors";

// Persetujuan klaim

export async function approveClaim(claimId: string): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  const claim = await prisma.claim.findUnique({
    where: { id: claimId },
    include: { report: { select: { id: true, itemName: true } } },
  });

  if (!claim) throw new HttpError(404, "Klaim tidak ditemukan.");

  await prisma.$transaction(async (tx) => {
    const active = await tx.claim.findFirst({
      where: { reportId: claim.reportId, status: { in: ["APPROVED", "COMPLETED"] } },
      select: { id: true },
    });
    if (active) conflict("Laporan sudah memiliki klaim yang disetujui.");
    await tx.claim.update({
      where: { id: claimId, status: "PENDING", report: { status: "VERIFIED" } },
      data: { status: "APPROVED", approvedAt: new Date() },
    });

    // Ambil claimantId dari klaim terdampak sebelum menolaknya untuk keperluan notifikasi.
    const otherPendingClaims = await tx.claim.findMany({
      where: {
        reportId: claim.reportId,
        id: { not: claimId },
        status: "PENDING",
      },
      select: { id: true, claimantId: true },
    });

    // Tolak semua klaim lain untuk laporan yang sama.
    await tx.claim.updateMany({
      where: {
        reportId: claim.reportId,
        id: { not: claimId },
        status: "PENDING",
      },
      data: {
        status: "REJECTED",
        rejectionReason: "Klaim lain untuk barang ini telah disetujui.",
      },
    });

    // Beri tahu setiap pengklaim yang klaimnya ditolak otomatis.
    for (const rejected of otherPendingClaims) {
      await tx.notification.create({
        data: {
          userId: rejected.claimantId,
          type: "CLAIM_REJECTED",
          message: `Klaim Anda untuk "${claim.report.itemName}" ditolak. Alasan: Klaim lain untuk barang ini telah disetujui.`,
          data: { claimId: rejected.id, reportId: claim.reportId },
        },
      });
    }

    await tx.notification.create({
      data: {
        userId: claim.claimantId,
        type: "CLAIM_APPROVED",
        message: `Klaim Anda untuk "${claim.report.itemName}" telah disetujui! Silakan ambil di Front Office.`,
        data: { claimId: claim.id, reportId: claim.reportId },
      },
    });

    await tx.auditLog.create({
      data: {
        action: "CLAIM_APPROVED",
        actorId: user.id,
        targetType: "Claim",
        targetId: claimId,
        detail: `Admin '${profile.name}' menyetujui klaim untuk "${claim.report.itemName}".`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}

// Penolakan klaim

export async function rejectClaim(claimId: string, reason: string): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  if (!reason || reason.trim().length < 5) {
    return { success: false, error: "Alasan penolakan wajib diisi (minimal 5 karakter)." };
  }

  const claim = await prisma.claim.findUnique({
    where: { id: claimId },
    include: { report: { select: { itemName: true } } },
  });

  if (!claim) throw new HttpError(404, "Klaim tidak ditemukan.");

  await prisma.$transaction(async (tx) => {
    await tx.claim.update({
      where: { id: claimId, status: "PENDING" },
      data: { status: "REJECTED", rejectionReason: reason.trim() },
    });

    await tx.notification.create({
      data: {
        userId: claim.claimantId,
        type: "CLAIM_REJECTED",
        message: `Klaim Anda untuk "${claim.report.itemName}" ditolak. Alasan: ${reason.trim()}`,
        data: { claimId: claim.id, reportId: claim.reportId },
      },
    });

    await tx.auditLog.create({
      data: {
        action: "CLAIM_REJECTED",
        actorId: user.id,
        targetType: "Claim",
        targetId: claimId,
        detail: `Admin '${profile.name}' menolak klaim untuk "${claim.report.itemName}". Alasan: ${reason.trim()}`,
      },
    });
  });

  return { success: true };
}

// Penyelesaian klaim dan serah terima

export async function completeClaim(claimId: string, handoverPhotoUrl: string): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  if (!handoverPhotoUrl) {
    return { success: false, error: "Foto serah terima barang wajib diunggah." };
  }

  const claim = await prisma.claim.findUnique({
    where: { id: claimId },
    include: { report: { select: { id: true, itemName: true, reporterId: true } } },
  });

  if (!claim) throw new HttpError(404, "Klaim tidak ditemukan.");

  await prisma.$transaction(async (tx) => {
    // Atur status klaim menjadi COMPLETED.
    await tx.claim.update({
      where: { id: claimId, status: "APPROVED" },
      data: { status: "COMPLETED", completedAt: new Date(), handoverPhotoUrl },
    });

    // Atur status laporan menjadi CLAIMED.
    await tx.report.update({
      where: { id: claim.reportId, status: "VERIFIED" },
      data: { status: "CLAIMED" },
    });

    // Kirim notifikasi kepada pengklaim.
    await tx.notification.create({
      data: {
        userId: claim.claimantId,
        type: "CLAIM_COMPLETED",
        message: `Serah terima "${claim.report.itemName}" telah selesai. Terima kasih!`,
        data: { claimId: claim.id, reportId: claim.reportId },
      },
    });

    // Kirim notifikasi kepada pelapor.
    await tx.notification.create({
      data: {
        userId: claim.report.reporterId,
        type: "REPORT_CLAIMED",
        message: `Barang "${claim.report.itemName}" telah diserahkan ke pemiliknya.`,
        data: { reportId: claim.reportId },
      },
    });

    await tx.auditLog.create({
      data: {
        action: "CLAIM_COMPLETED",
        actorId: user.id,
        targetType: "Claim",
        targetId: claimId,
        detail: `Admin '${profile.name}' menyelesaikan serah terima "${claim.report.itemName}".`,
      },
    });
  });

  return { success: true };
}

// Pembuatan klaim manual untuk pengguna luring atau tamu

export async function createManualClaim(formData: FormData): Promise<{ success: boolean; error?: string }> {
  const { user, profile } = await requireAdmin();

  const reportId = formData.get("reportId") as string;
  const claimantType = formData.get("claimantType") as string; // Nilai yang didukung: "registered" dan "guest"
  const claimantId = formData.get("claimantId") as string | null;
  const guestName = (formData.get("guestName") as string)?.trim();
  const guestPhone = (formData.get("guestPhone") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const directHandover = formData.get("directHandover") === "true";

  // Validasi
  if (!reportId) return { success: false, error: "Laporan wajib dipilih." };
  if (!description || description.length < 5) {
    return { success: false, error: "Deskripsi/catatan verifikasi minimal 5 karakter." };
  }

  if (!["guest", "registered"].includes(claimantType)) throw new HttpError(400, "Tipe pengklaim tidak valid.");
  if (claimantType === "registered" && !claimantId) {
    return { success: false, error: "Pilih user pengambil." };
  }
  if (claimantType === "guest") {
    if (!guestName || guestName.length < 2) {
      return { success: false, error: "Nama tamu wajib diisi (minimal 2 karakter)." };
    }
    if (!guestPhone || guestPhone.length < 8) {
      return { success: false, error: "No. HP tamu wajib diisi (minimal 8 digit)." };
    }
  }

  // Pastikan laporan tersedia dengan status VERIFIED.
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { id: true, itemName: true, reporterId: true, status: true },
  });
  if (!report) return { success: false, error: "Laporan tidak ditemukan." };
  if (report.status !== "VERIFIED") {
    return { success: false, error: "Hanya laporan berstatus VERIFIED yang dapat diklaim." };
  }

  const isGuest = claimantType === "guest";
  const actualClaimantId = isGuest ? user.id : (claimantId || user.id);

  await prisma.$transaction(async (tx) => {
    const available = await tx.report.findFirst({
      where: {
        id: reportId,
        status: "VERIFIED",
        claims: { none: { status: { in: ["APPROVED", "COMPLETED"] } } },
      },
      select: { id: true },
    });
    if (!available) conflict("Barang ini sudah diklaim atau statusnya telah berubah.");
    // Buat klaim bertipe OFFLINE.
    const newClaim = await tx.claim.create({
      data: {
        reportId,
        claimantId: actualClaimantId,
        type: "OFFLINE",
        status: directHandover ? "COMPLETED" : "APPROVED",
        description,
        adminNote: `Klaim manual oleh admin ${profile.name}`,
        isGuest,
        guestName: isGuest ? guestName : null,
        guestPhone: isGuest ? guestPhone : null,
        approvedAt: new Date(),
        completedAt: directHandover ? new Date() : null,
      },
    });

    // Tandai laporan sebagai CLAIMED jika barang langsung diserahkan.
    if (directHandover) {
      await tx.report.update({
        where: { id: reportId, status: "VERIFIED" },
        data: { status: "CLAIMED" },
      });
    }

    // Tolak klaim lain yang masih PENDING untuk laporan ini.
    await tx.claim.updateMany({
      where: {
        reportId,
        id: { not: newClaim.id },
        status: "PENDING",
      },
      data: {
        status: "REJECTED",
        rejectionReason: "Barang telah diklaim secara manual oleh admin.",
      },
    });

    // Kirim notifikasi kepada pelapor.
    await tx.notification.create({
      data: {
        userId: report.reporterId,
        type: directHandover ? "CLAIM_COMPLETED" : "CLAIM_APPROVED",
        message: directHandover
          ? `Barang "${report.itemName}" telah diserahkan ke ${isGuest ? `tamu (${guestName})` : "pemiliknya"} melalui klaim manual.`
          : `Klaim manual untuk "${report.itemName}" telah dibuat dan disetujui.`,
        data: { claimId: newClaim.id, reportId },
      },
    });

    // Kirim notifikasi kepada pengklaim yang terdaftar.
    if (!isGuest && actualClaimantId !== report.reporterId) {
      await tx.notification.create({
        data: {
          userId: actualClaimantId,
          type: directHandover ? "CLAIM_COMPLETED" : "CLAIM_APPROVED",
          message: directHandover
            ? `Serah terima "${report.itemName}" telah selesai.`
            : `Klaim Anda untuk "${report.itemName}" telah disetujui. Silakan ambil di Front Office.`,
          data: { claimId: newClaim.id, reportId },
        },
      });
    }

    // Log audit
    await tx.auditLog.create({
      data: {
        action: directHandover ? "CLAIM_COMPLETED" : "CLAIM_APPROVED",
        actorId: user.id,
        targetType: "Claim",
        targetId: newClaim.id,
        detail: `Admin '${profile.name}' membuat klaim manual untuk "${report.itemName}" — ${isGuest ? `Tamu: ${guestName} (${guestPhone})` : `User: ${actualClaimantId}`}${directHandover ? " — Serah terima langsung" : ""}`,
      },
    });
  }, { isolationLevel: "Serializable" });

  return { success: true };
}
