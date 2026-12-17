import type { Jabatan } from "@prisma/client";
import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Pembuatan akun admin

export async function createAdminAccount(formData: FormData): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, profile: adminProfile } = await requireAdmin();

    const name = (formData.get("name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim();
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;
    const jabatan = (formData.get("jabatan") as string)?.toUpperCase();

    // Validasi
    if (!name || !email || !password || !jabatan) {
      return { success: false, error: "Semua field wajib diisi." };
    }
    if (password.length < 8) {
      return { success: false, error: "Password minimal 8 karakter." };
    }
    if (password !== confirmPassword) {
      return { success: false, error: "Konfirmasi password tidak cocok." };
    }
    if (!["SECURITY", "FRONT_OFFICE", "GURU_PIKET"].includes(jabatan)) {
      return { success: false, error: "Jabatan tidak valid." };
    }

    // Periksa apakah alamat email sudah terdaftar.
    const existing = await prisma.profile.findUnique({ where: { email } });
    if (existing) {
      return { success: false, error: "Email sudah terdaftar." };
    }

    // Buat akun di Supabase Auth.
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role: "ADMIN", jabatan },
    });

    if (authError || !authData.user) {
      return { success: false, error: `Gagal membuat akun: ${authError?.message}` };
    }

    // Buat profil di basis data.
    await prisma.$transaction(async (tx) => {
      await tx.profile.create({
        data: {
          id: authData.user.id,
          email,
          name,
          role: "ADMIN",
          jabatan: jabatan as Jabatan,
          status: "ACTIVE",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "ADMIN_CREATED",
          actorId: user.id,
          targetType: "User",
          targetId: authData.user.id,
          detail: `Admin '${adminProfile.name}' membuat akun admin baru '${name}' (${jabatan}).`,
        },
      });
    });

    return { success: true };
  } catch (err) {
    console.error("createAdminAccount error:", err);
    return { success: false, error: "Gagal membuat akun admin." };
  }
}

// Penghapusan pengguna oleh admin

export async function adminDeleteUser(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { user: adminUser, profile: adminProfile } = await requireAdmin();

    // Cegah admin menghapus akunnya sendiri.
    if (userId === adminUser.id) {
      return { success: false, error: "Anda tidak dapat menghapus akun Anda sendiri." };
    }

    const targetProfile = await prisma.profile.findUnique({
      where: { id: userId },
    });

    if (!targetProfile) {
      return { success: false, error: "User tidak ditemukan." };
    }

    // Periksa laporan aktif.
    const activeReportCount = await prisma.report.count({
      where: {
        reporterId: userId,
        status: { in: ["PENDING", "VERIFIED", "AWAITING_PICKUP"] },
      },
    });

    if (activeReportCount > 0) {
      return {
        success: false,
        error: `User memiliki ${activeReportCount} laporan aktif. Selesaikan/tolak semua laporan terlebih dahulu sebelum menghapus akun.`,
      };
    }

    // Periksa klaim aktif.
    const activeClaimCount = await prisma.claim.count({
      where: {
        claimantId: userId,
        status: { in: ["PENDING", "APPROVED"] },
      },
    });

    if (activeClaimCount > 0) {
      return {
        success: false,
        error: `User memiliki ${activeClaimCount} klaim aktif. Selesaikan semua klaim terlebih dahulu.`,
      };
    }

    // 1. Kumpulkan dan hapus berkas dari penyimpanan
    const reportImages = await prisma.reportImage.findMany({
      where: { report: { reporterId: userId } },
    });
    if (reportImages.length > 0) {
      await supabaseAdmin.storage
        .from("report-images")
        .remove(reportImages.map((img) => img.fileName));
    }

    const claimImages = await prisma.claimImage.findMany({
      where: { claim: { claimantId: userId } },
    });
    if (claimImages.length > 0) {
      await supabaseAdmin.storage
        .from("claim-images")
        .remove(claimImages.map((img) => img.fileName));
    }

    const foundMatchImages = await prisma.foundMatchImage.findMany({
      where: { foundMatch: { finderId: userId } },
    });
    if (foundMatchImages.length > 0) {
      await supabaseAdmin.storage
        .from("found-match-images")
        .remove(foundMatchImages.map((img) => img.fileName));
    }

    // 2. Hapus semua data pengguna yang terkait
    await prisma.$transaction(async (tx) => {
      await tx.comment.deleteMany({ where: { authorId: userId } });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.foundMatchImage.deleteMany({ where: { foundMatch: { finderId: userId } } });
      await tx.foundMatch.deleteMany({ where: { finderId: userId } });
      await tx.claimImage.deleteMany({ where: { claim: { claimantId: userId } } });
      await tx.claim.deleteMany({ where: { claimantId: userId } });
      await tx.reportImage.deleteMany({ where: { report: { reporterId: userId } } });
      await tx.report.deleteMany({ where: { reporterId: userId } });
      await tx.profile.delete({ where: { id: userId } });

      await tx.auditLog.create({
        data: {
          action: "USER_DELETED",
          actorId: adminUser.id,
          targetType: "User",
          targetId: userId,
          detail: `Admin '${adminProfile.name}' menghapus akun '${targetProfile.name}' (${targetProfile.email}, ${targetProfile.role}).`,
        },
      });
    });

    // 3. Hapus akun dari Supabase Auth
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authError) {
      console.error("Failed to delete Supabase auth user:", authError.message);
    }

    return { success: true };
  } catch (error) {
    console.error("adminDeleteUser error:", error);
    return { success: false, error: "Gagal menghapus user." };
  }
}
