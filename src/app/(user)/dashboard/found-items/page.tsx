import { requireAuth } from "@/server/auth/guard";
import { getPublicReportList } from "@/features/reports/server/public-report-list.query";
import { ItemsFilterClient } from "@/features/reports/components/user/items-filter-client";

export const metadata = {
  title: "Barang Ditemukan — LostFound SMKFN",
  description: "Daftar semua laporan barang ditemukan di SMK Forward Nusantara",
};

export default async function FoundItemsPage({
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
    type: "FOUND",
    page: params.page,
    q: params.q,
    status: params.status,
    category: params.category,
  });

  return (
    <div className="flex flex-col gap-6">
      <ItemsFilterClient reportType="found" initial={result} />
    </div>
  );
}
