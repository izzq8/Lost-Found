"use server";

import { prisma } from "@/server/database/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";
import { redirect } from "next/navigation";

// Skema Zod dengan aturan validasi ketat untuk keamanan dan pengalaman pengguna.
const registerSchema = z.object({
  name: z.string().min(3, "Nama lengkap harus minimal 3 karakter"),
  email: z.string().email("Format email tidak valid"),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .regex(/[a-zA-Z]/, "Password harus memiliki setidaknya satu huruf")
    .regex(/[0-9]/, "Password harus memiliki setidaknya satu angka"),
  enrollmentCode: z.string().min(1, "Kode Pendaftaran wajib diisi"),
});

export type RegisterState = {
  error?: string;
  fieldErrors?: {
    name?: string[];
    email?: string[];
    password?: string[];
    enrollmentCode?: string[];
  };
  success?: boolean;
};

export async function registerAction(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const raw = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    enrollmentCode: (formData.get("enrollmentCode") as string).toUpperCase(),
  };

  // 1. Validasi dengan Zod
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { name, email, password, enrollmentCode } = parsed.data;

  try {
    // 2. Validasi kode melalui Prisma
    const validCode = await prisma.enrollmentCode.findFirst({
      where: {
        code: enrollmentCode,
        status: "ACTIVE",
        OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }],
      },
    });

    if (!validCode) {
      return {
        fieldErrors: {
          enrollmentCode: ["Kode Pendaftaran tidak valid atau sudah kedaluwarsa"],
        },
      };
    }

    // 3. Tentukan jabatan berdasarkan tipe kode
    const jabatan = validCode.type === "SISWA" ? "SISWA" : "GURU";

    // 4. Buat pengguna di Supabase Auth melalui admin agar email langsung terkonfirmasi
    const { data: authUser, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          name,
          role: "USER",
          jabatan,
        },
      });

    if (authError || !authUser.user) {
      // Tangani kasus alamat email sudah terdaftar secara khusus.
      if (authError?.message.includes("already registered")) {
        return { fieldErrors: { email: ["Email ini sudah terdaftar"] } };
      }
      return { error: `Gagal mengakses layanan autentikasi: ${authError?.message}` };
    }

    const userId = authUser.user.id;

    // 5. Buat profil, perbarui jumlah penggunaan kode, dan catat log audit dalam satu transaksi Prisma
    try {
      await prisma.$transaction(async (tx) => {
        // Buat profil.
        await tx.profile.create({
          data: {
            id: userId,
            email,
            name,
            role: "USER",
            jabatan,
            status: "ACTIVE",
          },
        });

        // Tambah jumlah penggunaan kode.
        await tx.enrollmentCode.update({
          where: { id: validCode.id },
          data: { usageCount: { increment: 1 } },
        });

        // Catat log audit.
        await tx.auditLog.create({
          data: {
            action: "USER_REGISTERED",
            actorId: userId,
            targetType: "Profile",
            targetId: userId,
            detail: `User '${name}' mendaftar sebagai ${jabatan} menggunakan kode ${validCode.code}`,
          },
        });
      });
    } catch (transactionError) {
      // Hapus akun dari Supabase Auth jika transaksi Prisma gagal.
      // Pastikan setiap akun yang bisa masuk memiliki profil di basis data.
      console.error("[Register] Transaction Failed. Rolling back Supabase Auth.", transactionError);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return { error: "Gagal menyimpan data database. Pendaftaran dibatalkan otomatis demi keamanan." };
    }

  } catch (err) {
    console.error("[Register Action Error]", err);
    return { error: "Terjadi kesalahan internal server" };
  }

  // 6. Masukkan pengguna secara otomatis
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signInWithPassword({
    email,
    password,
  });

  // 7. Alihkan pengguna ke dasbor
  redirect("/dashboard");
}
