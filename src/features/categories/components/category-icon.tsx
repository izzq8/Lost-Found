import Image from "next/image";
import { Package } from "lucide-react";
import { isHttpImageUrl } from "@/lib/utils/image-client";

interface CategoryIconProps {
  name: string;
  imageUrl?: string | null;
  size?: number;
  className?: string;
  /** Nilai true membuat gambar memenuhi wadahnya dengan w-full h-full object-cover. */
  fill?: boolean;
}

/**
 * Ikon kategori mengikuti aturan berikut.
 * - Tampilkan gambar unggahan jika imageUrl adalah URL eksternal yang valid.
 * - Gunakan ikon Package sebagai cadangan.
 *
 * Pakai fill=true agar gambar memenuhi wadahnya,
 * misalnya pada kartu barang. Pakai fill=false (bawaan) untuk ikon sebaris.
 */
export function CategoryIcon({
  name,
  imageUrl,
  size = 24,
  className = "",
  fill = false,
}: CategoryIconProps) {
  const validImageUrl = isHttpImageUrl(imageUrl) ? imageUrl : null;

  if (validImageUrl) {
    if (fill) {
      return (
        <Image
          src={validImageUrl}
          alt={name}
          fill
          sizes="96px"
          className={`w-full h-full object-contain ${className}`}
        />
      );
    }
    return (
      <Image
        src={validImageUrl}
        alt={name}
        width={size}
        height={size}
        className={`object-cover rounded ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return <Package size={size} className={className} />;
}
