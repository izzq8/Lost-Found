import { z } from "zod";

export const MAX_CLAIM_IMAGES = 3;
export const MAX_CLAIM_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED_CLAIM_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const claimSchema = z.object({
  reportId: z.string().uuid({ message: "ID laporan tidak valid." }),
  description: z
    .string()
    .min(10, { message: "Deskripsi minimal 10 karakter." })
    .max(1000, { message: "Deskripsi maksimal 1000 karakter." }),
  // Validasi berkas gambar dilakukan di layanan server atau klien,
  // karena dukungan File pada skema Zod bergantung pada lingkungan Next.js.
});
