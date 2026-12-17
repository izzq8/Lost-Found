import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { uploadDocumentationPhoto } from "@/server/storage/documentation.service";

export const POST = endpoint("admin", async (request) => {
  const form = await readForm(request);
  return mutation(uploadDocumentationPhoto(form));
}, 201);
