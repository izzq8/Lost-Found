import "server-only";
import { z } from "zod";
import { requireAuth } from "@/server/auth/guard";
import { HttpError } from "@/server/http/errors";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const staging = "upload-staging";
const fields = z.enum(["file", "image", "images"]);
const maxBytes = 5 * 1024 * 1024;

export async function createUploadTicket() {
  const { user } = await requireAuth();
  const path = user.id + "/" + crypto.randomUUID();
  const { data, error } = await supabaseAdmin.storage.from(staging).createSignedUploadUrl(path);
  if (error) throw new HttpError(500, "Penyimpanan sementara belum tersedia.");
  return { path, signedUrl: data.signedUrl };
}

export async function validateImage(file: File, limit = maxBytes) {
  if (file.size > limit) throw new HttpError(413, "Ukuran foto melebihi batas.");
  const bytes = Buffer.from(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  const png = bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  const valid = (jpeg && file.type === "image/jpeg") || (png && file.type === "image/png") ||
    (webp && file.type === "image/webp");
  if (!valid) throw new HttpError(400, "Isi foto tidak sesuai dengan formatnya.");
  const extension = jpeg ? "jpg" : png ? "png" : "webp";
  return new File([file], "foto." + extension, { type: file.type });
}

export async function readForm(request: Request) {
  const { user } = await requireAuth();
  if (Number(request.headers.get("content-length")) > 16 * 1024 * 1024) {
    throw new HttpError(413, "Ukuran permintaan melebihi batas.");
  }
  const input = await request.formData().catch(() => {
    throw new HttpError(400, "Formulir tidak valid.");
  });
  const form = new FormData();
  const pending: { field: string; path: string }[] = [];
  const single = new Set<string>();
  let count = 0;
  const limit = new URL(request.url).pathname.startsWith("/api/admin/categories") ? 2 * 1024 * 1024 : maxBytes;

  for (const [key, value] of input) {
    if (value instanceof File && !value.name && !value.size) continue;
    const field = key.replace(/^upload:/, "");
    if (key.startsWith("upload:") || typeof value !== "string") {
      fields.parse(field);
      if (++count > 3 || (field !== "images" && single.has(field))) {
        throw new HttpError(400, "Jumlah foto melebihi batas.");
      }
      single.add(field);
      if (typeof value === "string") {
        const [owner, id, ...extra] = value.split("/");
        if (owner !== user.id || extra.length) throw new HttpError(403, "Berkas tidak diizinkan.");
        z.uuid().parse(id);
        pending.push({ field, path: value });
      } else {
        form.append(field, await validateImage(value, limit));
      }
    } else {
      if (fields.safeParse(field).success) throw new HttpError(400, "Berkas tidak valid.");
      if (field.endsWith("Id") && value) z.uuid().parse(value);
      if (field === "claimantType") z.enum(["registered", "guest"]).parse(value);
      form.append(field, value);
    }
  }

  if (pending.length) {
    const bucket = supabaseAdmin.storage.from(staging);
    try {
      for (const item of pending) {
        const { data, error } = await bucket.download(item.path);
        if (error) throw new HttpError(400, "Unggahan tidak ditemukan atau kedaluwarsa.");
        form.append(item.field, await validateImage(new File([data], "foto", { type: data.type }), limit));
      }
    } finally {
      await bucket.remove(pending.map(item => item.path));
    }
  }
  return form;
}
