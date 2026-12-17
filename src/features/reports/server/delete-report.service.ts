import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Penghapusan laporan oleh admin

export async function adminDeleteReport(
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, profile } = await requireAdmin();

    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        images: true,
        claims: { include: { images: true } },
        foundMatches: { include: { images: true } },
        comments: true,
      },
    });

    if (!report) {
      return { success: false, error: "Laporan tidak ditemukan." };
    }

    // Penghapusan tersedia untuk laporan PENDING dan REJECTED.
    if (!["PENDING", "REJECTED"].includes(report.status)) {
      return {
        success: false,
        error: `Hanya laporan berstatus PENDING atau REJECTED yang dapat dihapus oleh admin. Status saat ini: ${report.status}.`,
      };
    }

    // 1. Kumpulkan semua berkas yang akan dihapus dari penyimpanan
    const filesToDelete: { bucket: string; files: string[] }[] = [];

    if (report.images.length > 0) {
      filesToDelete.push({
        bucket: "report-images",
        files: report.images.map((img) => img.fileName),
      });
    }

    for (const claim of report.claims) {
      if (claim.images.length > 0) {
        filesToDelete.push({
          bucket: "claim-images",
          files: claim.images.map((img) => img.fileName),
        });
      }
    }

    for (const fm of report.foundMatches) {
      if (fm.images.length > 0) {
        filesToDelete.push({
          bucket: "found-match-images",
          files: fm.images.map((img) => img.fileName),
        });
      }
    }

    // 2. Hapus berkas dari penyimpanan
    for (const { bucket, files } of filesToDelete) {
      const { error } = await supabaseAdmin.storage.from(bucket).remove(files);
      if (error) {
        console.error(`Failed to delete from ${bucket}:`, error.message);
      }
    }

    // 3. Hapus data terkait dalam satu transaksi
    await prisma.$transaction(async (tx) => {
      await tx.comment.deleteMany({ where: { reportId } });
      await tx.claimImage.deleteMany({ where: { claim: { reportId } } });
      await tx.claim.deleteMany({ where: { reportId } });
      await tx.foundMatchImage.deleteMany({ where: { foundMatch: { reportId } } });
      await tx.foundMatch.deleteMany({ where: { reportId } });
      await tx.reportImage.deleteMany({ where: { reportId } });
      await tx.report.delete({ where: { id: reportId } });

      await tx.auditLog.create({
        data: {
          action: "ADMIN_REPORT_DELETED",
          actorId: user.id,
          targetType: "Report",
          targetId: reportId,
          detail: `Admin '${profile.name}' menghapus laporan ${report.type}: "${report.itemName}" (status: ${report.status}).`,
        },
      });
    });

    return { success: true };
  } catch (error) {
    console.error("adminDeleteReport error:", error);
    return { success: false, error: "Gagal menghapus laporan." };
  }
}
