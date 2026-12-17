"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { OptimizedThumbnail } from "@/components/shared/optimized-thumbnail";
import { updateParams } from "@/hooks/use-api-list";
import type { AdminClaimsResult } from "@/features/claims/types";

type Props = Pick<AdminClaimsResult, "items" | "pagination"> & { isValidating: boolean };

export function ClaimsTable({ items: claims, pagination, isValidating }: Props) {
  return (
    <>
      <div className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
        {/* Tabel untuk desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50">
                {["#", "Gambar", "Tanggal", "Pengklaim", "Barang Diklaim", "Kategori", "Status", "Dok. Foto", "Aksi"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {claims.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-400">
                    Tidak ada klaim yang sesuai filter.
                  </td>
                </tr>
              ) : (
                claims.map((c, i) => {
                  const thumbnailUrl = c.imageUrl || null;

                  return (
                    <tr key={c.id} className="border-t border-slate-100 hover:bg-orange-50/30 transition-colors">
                      <td className="px-4 py-3 text-sm text-slate-400">{(pagination.page - 1) * pagination.pageSize + i + 1}</td>
                      <td className="px-4 py-3">
                        <OptimizedThumbnail
                          src={thumbnailUrl}
                          fallbackSrc={c.categoryImageUrl}
                          alt={c.itemName}
                          fallbackAlt={c.category}
                          className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0"
                          sizes="40px"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-slate-800">{c.claimantName}</p>
                        <p className="text-xs text-slate-400 capitalize">{c.claimantJabatan.toLowerCase().replace(/_/g, " ")}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700 font-medium">{c.itemName}</td>
                      <td className="px-4 py-3 text-sm text-slate-500">{c.category}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3">
                        {c.handoverPhotoUrl ? (
                          <a href={c.handoverPhotoUrl} target="_blank" rel="noopener noreferrer" title="Foto Serah Terima">
                            <OptimizedThumbnail
                              src={c.handoverPhotoUrl}
                              alt="Serah Terima"
                              className="relative w-8 h-8 rounded overflow-hidden border border-slate-200 hover:ring-2 hover:ring-orange-300 transition-all"
                              sizes="32px"
                            />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/claims/${c.id}`}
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

        {/* Daftar kartu untuk perangkat seluler */}
        <div className="md:hidden divide-y divide-slate-50">
          {claims.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-slate-400">
              Tidak ada klaim yang sesuai filter.
            </div>
          ) : (
            claims.map((c) => {
              const thumbnailUrl = c.imageUrl || null;
              return (
                <Link key={c.id} href={`/admin/claims/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-orange-50/30 transition-colors">
                  <OptimizedThumbnail
                    src={thumbnailUrl}
                    fallbackSrc={c.categoryImageUrl}
                    alt={c.itemName}
                    fallbackAlt={c.category}
                    className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0"
                    sizes="48px"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{c.itemName}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                      <span>{c.claimantName}</span>
                      <span>·</span>
                      <span>{new Date(c.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</span>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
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
  );
}
