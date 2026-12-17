import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { changePassword } from "@/features/users/server/profile.service";

export const PATCH = endpoint("user", async (request) => {
  const { currentPassword, newPassword } = await json(request, z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(1),
  }));
  return mutation(changePassword(currentPassword, newPassword));
});
