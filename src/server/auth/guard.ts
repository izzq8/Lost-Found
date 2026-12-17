import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { prisma } from "@/server/database/client";
import { cache } from "react";
import { AsyncLocalStorage } from "node:async_hooks";
import { HttpError } from "@/server/http/errors";

/**
 * Pastikan permintaan berasal dari pengguna aktif yang sudah masuk.
 * Kembalikan akun autentikasi dan profil dari basis data.
 * Lempar kesalahan jika pengguna belum masuk atau akunnya dinonaktifkan.
 */
const getSession = cache(async function loadSession() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new HttpError(401, "Silakan login terlebih dahulu");
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });

  if (!profile) {
    throw new HttpError(401, "Profil tidak ditemukan");
  }

  if (profile.status === "DEACTIVATED") {
    throw new HttpError(403, "Akun Anda telah dinonaktifkan");
  }

  return { user, profile };
});

type Session = Awaited<ReturnType<typeof getSession>>;
const sessions = new AsyncLocalStorage<Session>();

// Gunakan sesi yang sudah diperiksa dalam permintaan HTTP yang sama.
export function withSession<T>(session: Session, handler: () => Promise<T>) {
  return sessions.run(session, handler);
}

export async function requireAuth() {
  return sessions.getStore() ?? getSession();
}

/**
 * Pastikan permintaan berasal dari admin yang aktif.
 * Lempar kesalahan jika peran pengguna berbeda dari admin.
 */
export const requireAdmin = cache(async function requireAdmin() {
  const { user, profile } = await requireAuth();

  if (profile.role !== "ADMIN") {
    throw new HttpError(403, "Hanya admin yang dapat mengakses fitur ini");
  }

  return { user, profile };
});
