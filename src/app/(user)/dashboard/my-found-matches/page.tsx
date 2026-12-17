import { getMyFoundMatches } from "@/features/found-matches/server/my-found-matches.query";
import { requireAuth } from "@/server/auth/guard";
import { MyFoundMatches } from "@/features/found-matches/components/user/my-found-matches";

export const metadata = {
  title: "Riwayat Penemuan Saya — LostFound SMKFN",
  description: "Daftar laporan barang yang pernah Anda temukan dan dilaporkan ke sistem",
};

export default async function MyFoundMatchesPage() {
  const { user } = await requireAuth();

  const foundMatches = await getMyFoundMatches(user.id);

  return <MyFoundMatches foundMatches={foundMatches} />;
}
