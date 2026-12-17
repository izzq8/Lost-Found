import { request, RequestError } from "./request";

type Ticket = { path: string; signedUrl: string };

export async function prepareForm(input: FormData) {
  const files = [...input.values()].filter(value => value instanceof File);
  if (!files.length) return input;
  const form = new FormData();
  for (const [key, value] of input) {
    if (typeof value === "string") {
      form.append(key, value);
      continue;
    }
    if (value.size === 0 && !value.name) continue;
    let ticket: Ticket;
    try {
      ticket = await request<Ticket>("/api/uploads", { method: "POST" });
    } catch (error) {
      // Kompatibilitas instalasi lama yang belum memiliki bucket sementara.
      const size = files.reduce((total, file) => total + file.size, 0);
      if (error instanceof RequestError && error.status === 500 && size <= 4 * 1024 * 1024) {
        return input;
      }
      throw error;
    }
    const upload = new FormData();
    upload.append("cacheControl", "0");
    upload.append("", value);
    const response = await fetch(ticket.signedUrl, { method: "PUT", body: upload });
    if (!response.ok) {
      throw new RequestError(response.status, { code: "UPLOAD_FAILED", message: "Gagal mengunggah foto." });
    }
    form.append("upload:" + key, ticket.path);
  }
  return form;
}
