// Petakan jenis dan data notifikasi ke URL tujuan yang bisa dibuka.

type NotifData = Record<string, string> | null;

/**
 * Tentukan URL tujuan berdasarkan jenis dan data notifikasi.
 * Kembalikan null jika notifikasi tidak memiliki tujuan yang sesuai.
 */
export function getNotificationHref(
  type: string,
  data: NotifData,
  role: "USER" | "ADMIN" = "USER"
): string | null {
  const reportId = data?.reportId;
  const claimId = data?.claimId;
  const foundMatchId = data?.foundMatchId;

  if (role === "ADMIN") {
    switch (type) {
      // Peristiwa laporan membuka detail laporan admin.
      case "REPORT_SUBMITTED":
      case "REPORT_RESOLVED":
        return reportId ? `/admin/reports/${reportId}` : "/admin/reports";

      // Peristiwa klaim membuka detail klaim admin.
      case "NEW_CLAIM":
        return claimId ? `/admin/claims/${claimId}` : "/admin/claims";

      // Peristiwa Found Match membuka detail Found Match admin.
      case "FOUND_MATCH_SUBMITTED":
      case "FOUND_MATCH_COMPLETED":
        return foundMatchId ? `/admin/found-matches/${foundMatchId}` : "/admin/found-matches";

      // Peristiwa komentar
      case "NEW_COMMENT":
        if (claimId) return `/admin/claims/${claimId}`;
        if (reportId) return `/admin/reports/${reportId}`;
        return null;

      default:
        return null;
    }
  }

  // Peran USER
  switch (type) {
    // Peristiwa laporan membuka riwayat laporan pengguna.
    case "REPORT_VERIFIED":
    case "REPORT_REJECTED":
    case "REPORT_CLAIMED":
      return "/dashboard/my-reports";

    // Peristiwa klaim membuka riwayat klaim pengguna.
    case "CLAIM_APPROVED":
    case "CLAIM_REJECTED":
    case "CLAIM_COMPLETED":
    case "NEW_CLAIM":
      return "/dashboard/my-claims";

    // Peristiwa Found Match membuka detail barang hilang agar pemilik dapat melihat laporannya.
    case "FOUND_MATCH_APPROVED":
    case "FOUND_MATCH_REJECTED":
    case "FOUND_MATCH_ITEM_RECEIVED":
    case "FOUND_MATCH_COMPLETED":
    case "FOUND_MATCH_PENDING":
      return reportId ? `/dashboard/lost-items/${reportId}` : "/dashboard/my-reports";

    // Penemu menerima notifikasi atas pengajuan Found Match miliknya.
    case "FOUND_MATCH_SUBMITTED":
      return reportId ? `/dashboard/lost-items/${reportId}` : "/dashboard/lost-items";

    // Peristiwa komentar
    case "NEW_COMMENT":
      if (claimId) return "/dashboard/my-claims";
      if (reportId) return "/dashboard/my-reports";
      return null;

    default:
      return null;
  }
}
