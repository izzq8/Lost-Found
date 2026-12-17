import { getMyClaims } from "@/features/claims/server/my-claims.query";
import { requireAuth } from "@/server/auth/guard";
import { MyClaims } from "@/features/claims/components/user/my-claims";

export const metadata = {
  title: "Riwayat Klaim Saya — LostFound SMKFN",
  description: "Daftar klaim kepemilikan barang yang pernah Anda ajukan",
};

export default async function MyClaimsPage({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { user } = await requireAuth();
  const params = await searchParams;

  const claims = await getMyClaims(user.id);

  return <MyClaims claims={claims} success={params.success} />;
}
