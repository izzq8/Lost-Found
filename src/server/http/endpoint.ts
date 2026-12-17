import "server-only";
import { z } from "zod";
import { requireAdmin, requireAuth, withSession } from "@/server/auth/guard";
import { HttpError } from "./errors";
import type { MutationResult } from "@/types/api";

const codes: Record<number, string> = {
  400: "VALIDATION_ERROR",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  500: "INTERNAL_ERROR",
  503: "SERVICE_UNAVAILABLE",
};

const headers = { "Cache-Control": "private, no-store" };
type Context = { params: Promise<Record<string, string>> };
type Handler = (request: Request, params: Record<string, string>) => Promise<unknown>;

export function endpoint(access: "admin" | "user", handler: Handler, status = 200) {
  return async (request: Request, context: Context) => {
    try {
      const session = await (access === "admin" ? requireAdmin() : requireAuth());
      if (request.method !== "GET" && request.method !== "HEAD") {
        const source = request.headers.get("origin") ?? request.headers.get("referer");
        if (!source || URL.parse(source)?.origin !== new URL(request.url).origin) {
          throw new HttpError(403, "Asal permintaan tidak diizinkan.");
        }
      }
      // Meskipun tipe Next.js mewajibkan params, nilainya kosong saat rute statis dijalankan.
      const params = (await context.params) ?? {};
      if ("id" in params) z.uuid().parse(params.id);
      const data = await withSession(session, () => handler(request, params));
      return Response.json({ success: true, data }, { status, headers });
    } catch (cause) {
      const error = apiError(cause);
      return Response.json({
        success: false,
        error: { code: codes[error.status], message: error.message, fields: error.fields },
      }, { status: error.status, headers });
    }
  };
}

function apiError(cause: unknown) {
  if (cause instanceof HttpError) return cause;
  if (cause instanceof z.ZodError) {
    return new HttpError(400, "Data yang diberikan tidak valid.", z.flattenError(cause).fieldErrors);
  }
  if (cause instanceof Error && "code" in cause) {
    if (["P2034", "P2002", "P2025"].includes(String(cause.code))) {
      return new HttpError(409, "Data sudah berubah. Muat ulang sebelum mencoba lagi.");
    }
  }
  console.error("Permintaan API gagal", cause instanceof Error ? cause.name : "Unknown");
  return new HttpError(500, "Terjadi kesalahan pada server.");
}

export async function json<T>(request: Request, schema: z.ZodType<T>) {
  const value: unknown = await request.json().catch(() => {
    throw new HttpError(400, "Isi JSON tidak valid.");
  });
  return schema.parse(value);
}

export function query(request: Request) {
  return Object.fromEntries(new URL(request.url).searchParams);
}

export async function mutation(result: Promise<MutationResult>) {
  const { success, error, fieldErrors, ...data } = await result;
  if (!success) throw new HttpError(400, error || "Data tidak valid.", fieldErrors);
  return data;
}
