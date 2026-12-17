import "server-only";
import type { FieldErrors } from "@/types/api";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: FieldErrors,
  ) {
    super(message);
  }
}

export function conflict(message: string): never {
  throw new HttpError(409, message);
}

export function requireRecord<T>(record: T | null): T {
  if (!record) throw new HttpError(404, "Data tidak ditemukan.");
  return record;
}
