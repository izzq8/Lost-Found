import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { nanoid } from "nanoid";
import { MAX_IMAGES, MAX_IMAGE_SIZE_BYTES, reportSchema } from "@/features/reports/schemas/report.schema";
import { completeImageUploads, removeUploadedImages } from "@/server/storage/upload-batch";
import { HttpError } from "@/server/http/errors";

/**
 * Admin membuat laporan atas nama pengguna terdaftar.
 * Laporan terverifikasi otomatis karena dibuat oleh admin.
 */
export async function createProxyReport(
  formData: FormData
): Promise<{ success: boolean; error?: string; fieldErrors?: Record<string, string[]> }> {
  try {
    const { user: adminUser, profile: adminProfile } = await requireAdmin();

    const targetUserId = formData.get("targetUserId") as string;
    if (!targetUserId) {
      return { success: false, error: "User tujuan harus dipilih." };
    }

    // Pastikan pengguna tujuan terdaftar.
    const targetUser = await prisma.profile.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true, status: true },
    });

    if (!targetUser || targetUser.status !== "ACTIVE") {
      return { success: false, error: "User tidak ditemukan atau tidak aktif." };
    }

    // Validasi data formulir.
    const rawData = {
      type: formData.get("type") as string,
      itemName: formData.get("itemName") as string,
      categoryId: formData.get("categoryId") as string,
      location: formData.get("location") as string,
      date: formData.get("date") as string,
      time: (formData.get("time") as string) || "",
      description: (formData.get("description") as string) || "",
    };

    const parsed = reportSchema.safeParse(rawData);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as string;
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      });
      return { success: false, fieldErrors };
    }

    const validData = parsed.data;

    // Proses tanggal dan waktu.
    const dateStr = validData.date;
    const timeStr = validData.time || "00:00";
    const reportDate = new Date(`${dateStr}T${timeStr}:00`);

    // Unggah gambar.
    const imageFiles = formData.getAll("images") as File[];
    const validImages = imageFiles.filter((f) => f instanceof File && f.size > 0);
    if (validImages.length > MAX_IMAGES || validImages.some(file => file.size > MAX_IMAGE_SIZE_BYTES)) {
      return { success: false, error: "Maksimal 3 foto dengan ukuran 5MB per foto." };
    }

    const uploadedImages = await completeImageUploads("report-images", validImages.map(async file => {
      const buf = Buffer.from(await file.arrayBuffer());
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const fileName = `${targetUserId}/${Date.now()}-${nanoid(6)}.${ext}`;

      const { data, error } = await supabaseAdmin.storage
        .from("report-images")
        .upload(fileName, buf, { contentType: file.type, upsert: false });

      if (error || !data) {
        console.error("Unggahan foto laporan perwakilan gagal", error?.name);
        return null;
      }
      const { data: { publicUrl } } = supabaseAdmin.storage.from("report-images").getPublicUrl(data.path);
      return { url: publicUrl, fileName };
    }));

    // Buat laporan dalam satu transaksi.
    await prisma.$transaction(async (tx) => {
      const report = await tx.report.create({
        data: {
          type: validData.type,
          itemName: validData.itemName,
          categoryId: validData.categoryId,
          location: validData.location,
          date: reportDate,
          description: validData.description || null,
          reporterId: targetUserId,
          status: "VERIFIED", // Laporan terverifikasi otomatis oleh admin.
          images: uploadedImages.length > 0 ? {
            create: uploadedImages.map((img) => ({
              url: img.url,
              fileName: img.fileName,
            })),
          } : undefined,
        },
      });

      // Beri tahu pengguna.
      await tx.notification.create({
        data: {
          userId: targetUserId,
          type: "REPORT_VERIFIED",
          message: `Admin telah membuat laporan "${validData.itemName}" atas nama Anda. Laporan sudah diverifikasi.`,
          data: { reportId: report.id },
        },
      });

      // Log audit
      await tx.auditLog.create({
        data: {
          action: "REPORT_CREATED",
          actorId: adminUser.id,
          targetType: "Report",
          targetId: report.id,
          detail: `Admin '${adminProfile.name}' membuat laporan proxy untuk user '${targetUser.name}': "${validData.itemName}"`,
        },
      });
    }).catch(async error => {
      await removeUploadedImages("report-images", uploadedImages);
      throw error;
    });

    return { success: true };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error("createProxyReport error:", err);
    return { success: false, error: "Gagal membuat laporan. Silakan coba lagi." };
  }
}
