import { endpoint, mutation } from "@/server/http/endpoint";
import { readForm } from "@/server/storage/forms";
import { createComment } from "@/features/comments/server/comments.service";

export const POST = endpoint("user", async (request) => {
  const form = await readForm(request);
  return mutation(createComment(form));
}, 201);
