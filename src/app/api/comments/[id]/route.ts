import { endpoint, mutation } from "@/server/http/endpoint";
import { deleteComment } from "@/features/comments/server/comments.service";

export const DELETE = endpoint("user", async (_request, { id }) => {
  return mutation(deleteComment(id));
});
