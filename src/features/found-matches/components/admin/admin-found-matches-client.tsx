  "use client";

import { FormEvent, useMemo } from "react";
import { PageHero } from "@/components/shared/page-hero";
import { ListFeedback } from "@/components/shared/list-feedback";
import { updateParams, useApiList, useFilterDraft } from "@/hooks/use-api-list";
import type { AdminFoundMatchesResult } from "@/features/found-matches/types";
import { SearchCheck } from "lucide-react";
import { refreshData } from "@/lib/http/client";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { useRealtimeRefresh } from "@/hooks/use-realtime-refresh";
import { MultiSelectDropdown } from "@/components/shared/multi-select-dropdown";
import { OptimizedThumbnail } from "@/components/shared/optimized-thumbnail";

const statusTabs = ["Semua", "PENDING", "APPROVED", "ITEM_RECEIVED", "COMPLETED", "REJECTED"];
const tabLabels: Record<string, string> = {
  Semua: "Semua",
  PENDING: "Pending",
  APPROVED: "Approved",
  ITEM_RECEIVED: "Diterima",
  COMPLETED: "Selesai",
  REJECTED: "Ditolak",
};

export default function AdminFoundMatchesClient({ initial }: {
  initial: AdminFoundMatchesResult;
}) {
  const { result, error, retry, isValidating } = useApiList("/api/admin/found-matches", initial);
  const { items: matches, filters, pagination, counts, categories } = result;
  const [search, setSearch] = useFilterDraft(filters.q);
  const [selectedCategories, setSelectedCategories] = useFilterDraft(filters.categories);

  useRealtimeRefresh({
    tables: ["found_matches"],
    onEvent: () => void refreshData(),
    debounceMs: 1500,
  });

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ q: search.trim() || undefined });
  };

  const handleStatusChange = (status: string) => {
    updateParams({ status: status === "Semua" ? undefined : status });
  };

  const handleCategoryChange = (values: string[]) => {
    setSelectedCategories(values);
    updateParams({ category: values.length > 0 ? values.join(",") : undefined });
  };

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.name, label: c.name })),
    [categories]
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHero
        icon={SearchCheck}
        title="Manajemen Found Match"
        subtitle="Tinjau laporan penemuan barang hilang dari pengguna"
        badge={`${result.counts.PENDING ?? 0} menunggu`}
      />

      <ListFeedback error={error} retry={retry} isValidating={isValidating} />
      <>
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
          {statusTabs.map((s) => (
            <button
              key={s}
              onClick={() => handleStatusChange(s)}
              className={`px-3 py-2.5 whitespace-nowrap cursor-pointer transition-colors ${
                filters.status === s ? "border-b-2 border-orange-600 text-orange-600" : "text-slate-500 hover:text-slate-700"
              }`}
              style={{ fontSize: "14px", fontWeight: filters.status === s ? 600 : 500 }}
            >
              {tabLabels[s]}
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                s === "PENDING" && (counts.PENDING ?? 0) > 0 ? "bg-amber-100 text-amber-600" : "bg-slate-100 text-slate-400"
              }`}>
                {counts[s] || 0}
              </span>
            </button>
          ))}
        </div>

        <form className="flex flex-col sm:flex-row gap-3" onSubmit={handleSearch}>
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari penemu, pemilik, atau nama barang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 bg-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all text-sm"
            />
          </div>
        </form>

        <div className="flex flex-col sm:flex-row gap-3">
          <MultiSelectDropdown
            label="Kategori"
            options={categoryOptions}
            selected={selectedCategories}
            onChange={handleCategoryChange}
            searchPlaceholder="Cari kategori..."
          />
        </div>

        <div className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  {["#", "Gambar", "Tanggal", "Penemu", "Barang Hilang", "Pemilik", "Status", "Aksi"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matches.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-400">
                      Tidak ada found match yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  matches.map((m, i) => {
                    const thumbnailUrl = m.matchImageUrl || m.reportImageUrl || null;

                    return (
                      <tr key={m.id} className="border-t border-slate-100 hover:bg-orange-50/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-slate-400">{(pagination.page - 1) * pagination.pageSize + i + 1}</td>
                        <td className="px-4 py-3">
                          <OptimizedThumbnail
                            src={thumbnailUrl}
                            fallbackSrc={m.categoryImageUrl}
                            alt={m.itemName}
                            fallbackAlt={m.category}
                            className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0"
                            sizes="40px"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">
                          {new Date(m.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-slate-800">{m.finderName}</p>
                          <p className="text-xs text-slate-400 capitalize">{m.finderJabatan.toLowerCase().replace(/_/g, " ")}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700 font-medium">{m.itemName}</td>
                        <td className="px-4 py-3 text-sm text-slate-500">{m.ownerName}</td>
                        <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/found-matches/${m.id}`}
                            className="p-1.5 rounded-lg hover:bg-orange-50 text-orange-600 inline-flex items-center text-sm font-medium transition-colors"
                          >
                            <Eye size={16} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-50">
            {matches.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-slate-400">
                Tidak ada found match yang sesuai filter.
              </div>
            ) : (
              matches.map((m) => {
                const thumbnailUrl = m.matchImageUrl || m.reportImageUrl || null;
                return (
                  <Link key={m.id} href={`/admin/found-matches/${m.id}`} className="flex items-center gap-3 p-4 hover:bg-orange-50/30 transition-colors">
                    <OptimizedThumbnail
                      src={thumbnailUrl}
                      fallbackSrc={m.categoryImageUrl}
                      alt={m.itemName}
                      fallbackAlt={m.category}
                      className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0"
                      sizes="48px"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{m.itemName}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span>{m.finderName}</span>
                        <span>-&gt;</span>
                        <span>{m.ownerName}</span>
                      </div>
                    </div>
                    <StatusBadge status={m.status} />
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {pagination.totalPages > 1 && (
          <div className={`flex items-center justify-center gap-2 pt-1 ${isValidating ? "opacity-60" : ""}`}>
            <button
              type="button"
              onClick={() => updateParams({ page: String(pagination.page - 1) }, { resetPage: false })}
              disabled={!pagination.hasPreviousPage}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-default"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={16} className="text-slate-500" />
            </button>
            <span className="text-sm text-slate-600 font-medium">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              onClick={() => updateParams({ page: String(pagination.page + 1) }, { resetPage: false })}
              disabled={!pagination.hasNextPage}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-default"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={16} className="text-slate-500" />
            </button>
          </div>
        )}
      </>
    </div>
  );
}
