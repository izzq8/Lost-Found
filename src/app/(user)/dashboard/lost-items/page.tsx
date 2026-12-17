import { requireAuth } from "@/server/auth/guard";
import { getPublicReportList } from "@/features/reports/server/public-report-list.query";
import { ItemsFilterClient } from "@/features/reports/components/user/items-filter-client";

export const metadata = {
  title: "Barang Hilang — LostFound SMKFN",
  description: "Daftar semua laporan barang hilang di SMK Forward Nusantara",
};

export default async function LostItemsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    category?: string;
  }>;
}) {
  await requireAuth();
  const params = await searchParams;

  const result = await getPublicReportList({
    type: "LOST",
    page: params.page,
    q: params.q,
    status: params.status,
    category: params.category,
  });

  return (
    <div className="flex flex-col gap-6">
      <ItemsFilterClient reportType="lost" initial={result} />
    </div>
  );
}
