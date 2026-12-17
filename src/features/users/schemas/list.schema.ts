import { z } from "zod";
import { list, all } from "@/lib/http/list.schema";

export const usersList = list.extend({
  status: z.enum(["ACTIVE", "DEACTIVATED"]).optional(),
  role: z.enum([...all, "USER", "ADMIN"]).optional(),
  jabatan: z.enum([...all, "SISWA", "GURU", "SECURITY", "FRONT_OFFICE", "GURU_PIKET"]).optional(),
});
