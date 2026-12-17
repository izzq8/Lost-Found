import "server-only";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

export function documentationUrl(folder: string, id: string) {
  const { data } = supabaseAdmin.storage.from("report-images").getPublicUrl(folder + "/" + id + "/");
  return z.url().refine(url =>
    url.startsWith(data.publicUrl) && /^\d+-[\w-]+\.(jpg|png|webp)$/.test(url.slice(data.publicUrl.length)),
    "Foto harus berasal dari unggahan untuk transaksi ini.",
  );
}
