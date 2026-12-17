import { mutate } from "swr";
import type { MutationResult } from "@/types/api";
import { request, RequestError } from "./request";

export { request, RequestError };

export function refreshData() {
  return mutate(key => {
    const url = Array.isArray(key) ? key[0] : key;
    return typeof url === "string" && url.startsWith("/api/");
  });
}

export async function submit(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  payload?: FormData | Record<string, unknown>,
): Promise<MutationResult> {
  try {
    const options: RequestInit = { method };
    if (payload instanceof FormData) {
      const { prepareForm } = await import("./uploads");
      options.body = await prepareForm(payload);
    } else if (payload) {
      options.body = JSON.stringify(payload);
      options.headers = { "Content-Type": "application/json" };
    }
    const data = await request<Omit<MutationResult, "success">>(url, options);
    void refreshData();
    return { ...data, success: true };
  } catch (error) {
    if (error instanceof RequestError) {
      return { success: false, error: error.message, fieldErrors: error.detail.fields };
    }
    return { success: false, error: "Permintaan gagal. Periksa koneksi dan coba lagi." };
  }
}
