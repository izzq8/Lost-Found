import "server-only";
import { requireAdmin } from "@/server/auth/guard";
import { prisma } from "@/server/database/client";

/**
 * Cari pengguna aktif untuk daftar pilihan saat membuat laporan atas nama pengguna.
 */
export async function searchUsersForProxy(query: string) {
  await requireAdmin();

  const users = await prisma.profile.findMany({
    where: {
      status: "ACTIVE",
      role: "USER",
      name: { contains: query, mode: "insensitive" },
    },
    select: { id: true, name: true, email: true, jabatan: true },
    take: 10,
    orderBy: { name: "asc" },
  });

  return users;
}
