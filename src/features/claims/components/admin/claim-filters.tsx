"use client";

import { type FormEvent, useMemo } from "react";
import { Search } from "lucide-react";
import { MultiSelectDropdown } from "@/components/shared/multi-select-dropdown";
import { updateParams, useFilterDraft } from "@/hooks/use-api-list";
import type { AdminClaimsResult } from "@/features/claims/types";

const statusTabs = ["Semua", "PENDING", "APPROVED", "REJECTED", "COMPLETED"];
const tabLabels: Record<string, string> = {
  Semua: "Semua",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  COMPLETED: "Completed",
};

export function ClaimFilters({ filters, counts, categories }: Pick<AdminClaimsResult, "filters" | "counts" | "categories">) {
  const [search, setSearch] = useFilterDraft(filters.q);
  const [selectedCategories, setSelectedCategories] = useFilterDraft(filters.categories);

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
            placeholder="Cari pengklaim atau nama barang..."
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
    </>
  );
}
