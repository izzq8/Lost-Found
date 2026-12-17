import { getManualClaimOptions } from "@/features/claims/server/admin-claim-detail.query";
import { requireAdmin } from "@/server/auth/guard";
import { PageHero } from "@/components/shared/page-hero";
import { UserCheck } from "lucide-react";
import Link from "next/link";
import ManualClaimClient from "@/features/claims/components/admin/manual-claim-client";

export const metadata = {
  title: "Klaim Manual — LostFound SMKFN",
};

export default async function ManualClaimPage({ searchParams }: { searchParams: Promise<{ reportId?: string }> }) {
  const { user } = await requireAdmin();
  const resolvedParams = await searchParams;
  const preSelectedReportId = resolvedParams.reportId || null;

  const { serializedReports, users } = await getManualClaimOptions();

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/claims"
        className="flex items-center gap-1 text-orange-600 hover:underline w-fit text-sm font-medium"
      >
        ← Kembali ke Daftar Klaim
      </Link>

      <PageHero
        variant="default"
        icon={UserCheck}
        title="Klaim Manual"
        subtitle="Proses klaim barang untuk pengambilan langsung di Front Office (offline/tamu)"
      />

      <ManualClaimClient
        reports={serializedReports}
        users={users}
        adminId={user.id}
        preSelectedReportId={preSelectedReportId}
      />
    </div>
  );
}
