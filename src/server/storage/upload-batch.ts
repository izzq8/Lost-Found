import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { HttpError } from "@/server/http/errors";

type UploadedImage = { url: string; fileName: string };
type ImageBucket = "report-images" | "claim-images" | "found-match-images";

export async function removeUploadedImages(bucket: ImageBucket, images: UploadedImage[]) {
  if (!images.length) return;

  try {
    const { error } = await supabaseAdmin.storage.from(bucket).remove(images.map(image => image.fileName));
    if (error) console.error("Gagal membersihkan unggahan", bucket, error.name);
  } catch {
    console.error("Gagal membersihkan unggahan", bucket);
  }
}

export async function completeImageUploads(
  bucket: ImageBucket,
  uploads: Promise<UploadedImage | null>[],
) {
  // Tunggu semua unggahan agar foto yang berhasil bisa dibersihkan jika ada kegagalan.
  const results = await Promise.allSettled(uploads);
  const images = results.flatMap(result =>
    result.status === "fulfilled" && result.value ? [result.value] : [],
  );

  if (images.length !== results.length) {
    await removeUploadedImages(bucket, images);
    throw new HttpError(503, "Foto gagal diunggah. Data belum disimpan. Coba unggah kembali.");
  }
  return images;
}
