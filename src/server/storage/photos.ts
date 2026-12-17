import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

const buckets = new Set(["report-images", "claim-images", "found-match-images"]);
const fields = new Set(["url", "imageUrl", "reportImageUrl", "matchImageUrl", "handoverPhotoUrl", "pickupPhotoUrl"]);

// URL lama tetap menjadi referensi objek di basis data. Tanda tangan hanya untuk hasil baca.
export function mediaKey(value: string, origin: string) {
  const prefix = origin + "/storage/v1/object/public/";
  if (!value.startsWith(prefix)) return null;
  const [bucket, ...parts] = value.slice(prefix.length).split("/");
  if (!buckets.has(bucket) || !parts.length || parts.some(part =>
    !/^[\w.-]+$/.test(part) || part === "." || part === ".."
  )) return null;
  return { bucket, path: parts.join("/") };
}

// Panggil setelah menyaring visibilitas foto. Jangan menandatangani masukan dari klien.
export async function signPhotos<T>(result: T): Promise<T> {
  const origin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
  const groups = new Map<string, Map<string, Array<(url: string) => void>>>();
  function collect(item: unknown) {
    if (!item || typeof item !== "object" || item instanceof Date) return;
    if (Array.isArray(item)) return item.forEach(collect);
    const record = item as Record<string, unknown>;
    for (const [field, value] of Object.entries(record)) {
      if (typeof value === "object") {
        collect(value);
      } else if (typeof value === "string" && fields.has(field)) {
        const key = mediaKey(value, origin);
        if (!key) continue;
        const group = groups.get(key.bucket) ?? new Map<string, Array<(url: string) => void>>();
        groups.set(key.bucket, group);
        const setters = group.get(key.path) ?? [];
        setters.push(url => { record[field] = url; });
        group.set(key.path, setters);
        record[field] = "";
      }
    }
  }
  collect(result);
  await Promise.all([...groups].map(async ([bucket, group]) => {
    const paths = [...group.keys()];
    for (let offset = 0; offset < paths.length; offset += 100) {
      const batch = paths.slice(offset, offset + 100);
      const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrls(batch, 900);
      if (error) {
        console.error("Gagal menandatangani foto", bucket);
        continue;
      }
      for (const photo of data) {
        const { path, signedUrl } = photo;
        if (path && signedUrl && !photo.error) {
          group.get(path)?.forEach(set => set(signedUrl));
        }
      }
    }
  }));
  return result;
}
