import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";

// Pengelolaan kode pendaftaran

export async function generateEnrollmentCode(
  type: "SISWA" | "GURU"
): Promise<{ success: boolean; error?: string; code?: string }> {
  try {
    const { user, profile } = await requireAdmin();

    // Buat kode acak.
    const prefix = type === "SISWA" ? "FWD-SISWA" : "FWD-GURU";
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const code = `${prefix}-${suffix}`;

    // Hitung tanggal kedaluwarsa berdasarkan akhir semester berjalan.
    const now = new Date();
    const month = now.getMonth();
    // Januari–Juni berakhir 31 Juli. Juli–Desember berakhir 31 Januari tahun berikutnya.
    const expiredAt = month < 6
      ? new Date(now.getFullYear(), 6, 31)
      : new Date(now.getFullYear() + 1, 0, 31);

    await prisma.$transaction(async (tx) => {
      // Nonaktifkan kode aktif dengan tipe yang sama.
      await tx.enrollmentCode.updateMany({
        where: { type, status: "ACTIVE" },
        data: { status: "INACTIVE", deactivatedAt: new Date() },
      });

      // Buat kode baru.
      await tx.enrollmentCode.create({
        data: {
          code,
          type,
          status: "ACTIVE",
          createdBy: user.id,
          expiredAt,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "ENROLLMENT_CODE_GENERATED",
          actorId: user.id,
          targetType: "EnrollmentCode",
          detail: `Admin '${profile.name}' men-generate enrollment code ${type} baru: ${code}.`,
        },
      });
    });

    return { success: true, code };
  } catch (err) {
    console.error("generateEnrollmentCode error:", err);
    return { success: false, error: "Gagal membuat enrollment code." };
  }
}

export async function deactivateEnrollmentCode(
  codeId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, profile } = await requireAdmin();

    const ec = await prisma.enrollmentCode.findUnique({ where: { id: codeId } });
    if (!ec) return { success: false, error: "Code tidak ditemukan." };
    if (ec.status === "INACTIVE") return { success: false, error: "Code sudah nonaktif." };

    await prisma.$transaction(async (tx) => {
      await tx.enrollmentCode.update({
        where: { id: codeId },
        data: { status: "INACTIVE", deactivatedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          action: "ENROLLMENT_CODE_DEACTIVATED",
          actorId: user.id,
          targetType: "EnrollmentCode",
          targetId: codeId,
          detail: `Admin '${profile.name}' menonaktifkan enrollment code '${ec.code}'.`,
        },
      });
    });

    return { success: true };
  } catch (err) {
    console.error("deactivateEnrollmentCode error:", err);
    return { success: false, error: "Gagal menonaktifkan code." };
  }
}
