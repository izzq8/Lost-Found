import { getEnrollmentCodes } from "@/features/enrollment-codes/server/enrollment-codes.query";
import { endpoint, mutation, json } from "@/server/http/endpoint";
import { z } from "zod";
import { generateEnrollmentCode } from "@/features/enrollment-codes/server/enrollment-codes.service";

export const POST = endpoint("admin", async (request) => {
  const { type } = await json(request, z.object({
    type: z.enum(["SISWA", "GURU"]),
  }));
  return mutation(generateEnrollmentCode(type));
}, 201);

export const GET = endpoint("admin", async () => {
  return getEnrollmentCodes();
});
