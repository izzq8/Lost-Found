"use client";

import Link from "next/link";
import { ClipboardList, UserCheck } from "lucide-react";
import { PageHero } from "@/components/shared/page-hero";
import { ListFeedback } from "@/components/shared/list-feedback";
import { useAdminClaims } from "@/features/claims/hooks/use-admin-claims";
import { ClaimFilters } from "./claim-filters";
import { ClaimsTable } from "./claims-table";
import type { AdminClaimsResult } from "@/features/claims/types";

export default function AdminClaimsClient({ initial }: { initial: AdminClaimsResult }) {
  const { result, error, retry, isValidating } = useAdminClaims(initial);
  return (
    <div className="flex flex-col gap-6">
      <PageHero
        icon={ClipboardList}
        title="Manajemen Klaim"
        subtitle="Tinjau dan proses pengajuan klaim dari pengguna"
        badge={`${result.counts.PENDING ?? 0} menunggu`}
      >
        <Link
          href="/admin/claims/manual"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-orange-600 text-sm font-bold hover:bg-orange-50 transition-colors shadow-lg"
        >
          <UserCheck size={15} /> Klaim Manual
        </Link>
      </PageHero>

      <ListFeedback error={error} retry={retry} isValidating={isValidating} />
      <ClaimFilters filters={result.filters} counts={result.counts} categories={result.categories} />
      <ClaimsTable items={result.items} pagination={result.pagination} isValidating={isValidating} />
    </div>
  );
}
