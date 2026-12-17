import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const projectRef = "fswjooupaprwqumgkfpv";
const projectUrl = `https://${projectRef}.supabase.co`;
const adminProfile = { name: "Super Admin", role: "ADMIN", jabatan: "FRONT_OFFICE" } as const;
const categoryNames = [
  "Elektronik", "Tas & Dompet", "Pakaian & Aksesoris", "Alat Tulis & Buku",
  "Kartu & Identitas", "Botol & Tempat Makan", "Kunci", "Perlengkapan Olahraga",
  "Perhiasan & Barang Berharga", "Lainnya",
];

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.literal(projectUrl),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DIRECT_URL: z.string().refine(value => {
    const url = URL.parse(value);
    if (!url || url.protocol !== "postgresql:" || url.port !== "5432" || url.pathname !== "/postgres") return false;
    const direct = url.hostname === `db.${projectRef}.supabase.co` && url.username === "postgres";
    const pooler = url.hostname === "aws-1-ap-southeast-1.pooler.supabase.com" &&
      url.username === `postgres.${projectRef}`;
    return direct || pooler;
  }),
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  SEED_ADMIN_PASSWORD: z.string().min(12),
});

async function main() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map(issue => issue.path.join(".")).join(", ");
    console.error(`Isi atau periksa variabel .env atau .env.local untuk LostAndFound (${fields}).`);
    process.exitCode = 1;
    return;
  }

  const env = parsed.data;
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DIRECT_URL }) });
  const auth = createClient(projectUrl, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  }).auth.admin;
  const email = env.SEED_ADMIN_EMAIL;

  try {
    // Pastikan tabel tersedia sebelum membuat akun Auth.
    const [profile] = await Promise.all([
      prisma.profile.findUnique({ where: { email } }),
      prisma.category.count(),
    ]);
    if (profile && (profile.role !== "ADMIN" || profile.status !== "ACTIVE")) {
      console.error("Email sudah digunakan oleh profil yang bukan admin aktif.");
      process.exitCode = 1;
      return;
    }

    let adminId: string;
    if (profile) {
      const existing = await auth.getUserById(profile.id);
      if (existing.error || existing.data.user?.email?.toLowerCase() !== email) {
        console.error("Profil admin dan akun Supabase Auth tidak cocok.");
        process.exitCode = 1;
        return;
      }
      adminId = profile.id;
    } else {
      const created = await auth.createUser({
        email,
        password: env.SEED_ADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: adminProfile,
      });
      if (created.error || !created.data.user) {
        console.error("Akun admin gagal dibuat. Periksa kunci server dan ketersediaan email.");
        process.exitCode = 1;
        return;
      }
      adminId = created.data.user.id;
    }

    try {
      await prisma.$transaction([
        prisma.profile.upsert({
          where: { id: adminId },
          create: { id: adminId, email, ...adminProfile, status: "ACTIVE" },
          update: {},
        }),
        prisma.category.createMany({
          data: categoryNames.map(name => ({ name, imageUrl: "" })),
          skipDuplicates: true,
        }),
      ]);
    } catch {
      if (!profile) {
        // Hapus akun yang baru dibuat jika profilnya dipastikan belum tersimpan.
        const saved = await prisma.profile.findUnique({ where: { id: adminId } }).catch(() => undefined);
        if (saved === null) await auth.deleteUser(adminId).catch(() => undefined);
      }
      console.error("Penyimpanan profil dan kategori gagal. Periksa status akun Auth sebelum mengulang seed.");
      process.exitCode = 1;
      return;
    }

    console.log(`Admin aktif dan ${categoryNames.length} kategori dasar tersedia di LostAndFound.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Seed tidak dapat membaca tabel target. Periksa koneksi dan skema LostAndFound.");
  process.exitCode = 1;
});
