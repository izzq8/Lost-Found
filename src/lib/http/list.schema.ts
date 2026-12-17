import { z } from "zod";

export const list = z.object({
  q: z.string().trim().optional(),
  page: z.coerce.number().int().positive().max(1000000).optional(),
  category: z.string().optional(),
});

export const all = ["", "all", "Semua"] as const;
