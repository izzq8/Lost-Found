"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
  fallbackHref: string;
  fallbackLabel: string;
}

/**
 * Navigasi kembali mengikuti riwayat peramban.
 * - Panggil router.back() untuk kembali ke halaman sebelumnya.
 * - Gunakan fallbackHref saat URL dibuka langsung tanpa riwayat navigasi.
 */
export function BackButton({ fallbackHref, fallbackLabel }: BackButtonProps) {
  const router = useRouter();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // Periksa apakah tersedia halaman sebelumnya.
    // window.history.length > 1 menunjukkan ada entri sebelumnya di tab ini.
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <button
      onClick={handleClick}
      className="flex items-center gap-1 text-orange-600 hover:underline w-fit transition-colors text-sm font-medium cursor-pointer"
    >
      <ArrowLeft size={16} />
      {fallbackLabel}
    </button>
  );
}
