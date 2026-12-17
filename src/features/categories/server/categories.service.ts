import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Fungsi pembantu untuk unggahan gambar kategori

const ALLOWED_CATEGORY_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_CATEGORY_IMAGE_SIZE = 2 * 1024 * 1024;

// 2MB

const IMAGE_SIGNATURES: Record<string, number[][]> = {
  "image/jpeg": [[0xff, 0xd8, 0xff]],
  "image/png": [[0x89, 0x50, 0x4e, 0x47]],
  "image/webp": [[0x52, 0x49, 0x46, 0x46]],
};

async function validateImageMagicBytes(file: File, mimeType: string): Promise<boolean> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer.slice(0, 8));
  const signatures = IMAGE_SIGNATURES[mimeType];
  if (!signatures) return false;
  return signatures.some((sig) => sig.every((byte, idx) => bytes[idx] === byte));
}

async function uploadCategoryImage(file: File): Promise<{ url: string; fileName: string } | null> {
  try {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
    const fileName = `category-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const { data, error } = await supabaseAdmin.storage
      .from("category-images")
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error("Category image upload error:", error.message);
      return null;
    }

    const { data: { publicUrl } } = supabaseAdmin.storage
      .from("category-images")
      .getPublicUrl(data.path);

    return { url: publicUrl, fileName };
  } catch (err) {
    console.error("uploadCategoryImage failed:", err);
    return null;
  }
}

async function deleteCategoryImage(imageUrl: string) {
  try {
    // Ambil nama berkas dari URL.
    const url = new URL(imageUrl);
    const pathParts = url.pathname.split("/category-images/");
    if (pathParts.length < 2) return;
    const fileName = pathParts[1];
    await supabaseAdmin.storage.from("category-images").remove([fileName]);
  } catch (err) {
    console.error("deleteCategoryImage failed:", err);
  }
}

// Pengelolaan kategori

export async function createCategory(formData: FormData): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, profile } = await requireAdmin();

    const name = (formData.get("name") as string)?.trim();
    const file = formData.get("image");

    if (!name) return { success: false, error: "Nama kategori wajib diisi." };

    // Periksa apakah nama sudah digunakan.
    const existing = await prisma.category.findUnique({ where: { name } });
    if (existing) return { success: false, error: "Kategori dengan nama ini sudah ada." };

    // URL kosong menggunakan ikon bawaan kategori.
    let imageUrl = "";
    if (file !== null) {
      if (!(file instanceof File) || file.size === 0) {
        return { success: false, error: "File gambar tidak valid atau rusak." };
      }
      if (!ALLOWED_CATEGORY_IMAGE_TYPES.includes(file.type)) {
        return { success: false, error: "Format gambar harus JPEG, PNG, atau WebP." };
      }
      if (file.size > MAX_CATEGORY_IMAGE_SIZE) {
        return { success: false, error: "Ukuran gambar maksimal 2MB." };
      }
      if (!(await validateImageMagicBytes(file, file.type))) {
        return { success: false, error: "File gambar tidak valid atau rusak." };
      }

      const uploadResult = await uploadCategoryImage(file);
      if (!uploadResult) return { success: false, error: "Gagal mengunggah gambar." };
      imageUrl = uploadResult.url;
    }

    await prisma.$transaction(async (tx) => {
      const cat = await tx.category.create({
        data: { name, imageUrl },
      });

      await tx.auditLog.create({
        data: {
          action: "CATEGORY_CREATED",
          actorId: user.id,
          targetType: "Category",
          targetId: cat.id,
          detail: `Admin '${profile.name}' membuat kategori '${name}'.`,
        },
      });
    });

    return { success: true };
  } catch (err) {
    console.error("createCategory error:", err);
    return { success: false, error: "Gagal membuat kategori." };
  }
}

export async function updateCategory(formData: FormData): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, profile } = await requireAdmin();

    const categoryId = formData.get("categoryId") as string;
    const name = (formData.get("name") as string)?.trim();
    const file = formData.get("image") as File | null;
    const hasNewFile = file && file.size > 0;

    if (!categoryId) return { success: false, error: "ID kategori tidak valid." };
    if (!name) return { success: false, error: "Nama kategori wajib diisi." };

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) return { success: false, error: "Kategori tidak ditemukan." };

    // Periksa apakah kategori lain memakai nama yang sama.
    const existing = await prisma.category.findFirst({
      where: { name, id: { not: categoryId } },
    });
    if (existing) return { success: false, error: "Kategori dengan nama ini sudah ada." };

    let imageUrl = category.imageUrl;

    if (hasNewFile) {
      // Validasi berkas.
      if (!ALLOWED_CATEGORY_IMAGE_TYPES.includes(file.type)) {
        return { success: false, error: "Format gambar harus JPEG, PNG, atau WebP." };
      }
      if (file.size > MAX_CATEGORY_IMAGE_SIZE) {
        return { success: false, error: "Ukuran gambar maksimal 2MB." };
      }
      const isValid = await validateImageMagicBytes(file, file.type);
      if (!isValid) {
        return { success: false, error: "File gambar tidak valid atau rusak." };
      }

      // Unggah gambar baru.
      const uploadResult = await uploadCategoryImage(file);
      if (!uploadResult) return { success: false, error: "Gagal mengunggah gambar baru." };

      imageUrl = uploadResult.url;
    }

    await prisma.$transaction(async (tx) => {
      await tx.category.update({
        where: { id: categoryId },
        data: { name, imageUrl },
      });

      await tx.auditLog.create({
        data: {
          action: "CATEGORY_UPDATED",
          actorId: user.id,
          targetType: "Category",
          targetId: categoryId,
          detail: `Admin '${profile.name}' mengubah kategori menjadi '${name}'.`,
        },
      });
    }).catch(async error => {
      if (imageUrl !== category.imageUrl) await deleteCategoryImage(imageUrl);
      throw error;
    });

    if (category.imageUrl && imageUrl !== category.imageUrl) {
      await deleteCategoryImage(category.imageUrl);
    }

    return { success: true };
  } catch (err) {
    console.error("updateCategory error:", err);
    return { success: false, error: "Gagal mengubah kategori." };
  }
}

export async function deleteCategory(categoryId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { user, profile } = await requireAdmin();

    // Periksa apakah kategori ini dipakai dalam laporan.
    const reportCount = await prisma.report.count({ where: { categoryId } });
    if (reportCount > 0) {
      return { success: false, error: `Kategori ini digunakan oleh ${reportCount} laporan dan tidak bisa dihapus.` };
    }

    const cat = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!cat) return { success: false, error: "Kategori tidak ditemukan." };

    // Hapus gambar dari penyimpanan.
    if (cat.imageUrl) {
      await deleteCategoryImage(cat.imageUrl);
    }

    await prisma.$transaction(async (tx) => {
      await tx.category.delete({ where: { id: categoryId } });

      await tx.auditLog.create({
        data: {
          action: "CATEGORY_DELETED",
          actorId: user.id,
          targetType: "Category",
          targetId: categoryId,
          detail: `Admin '${profile.name}' menghapus kategori '${cat.name}'.`,
        },
      });
    });

    return { success: true };
  } catch (err) {
    console.error("deleteCategory error:", err);
    return { success: false, error: "Gagal menghapus kategori." };
  }
}
