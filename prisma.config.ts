import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Atur perintah pengisian data awal untuk Prisma 7.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Gunakan DIRECT_URL (port 5432) untuk operasi CLI.
    // Kueri aplikasi menggunakan DATABASE_URL (port 6543) melalui adapter PrismaPg.
    url: process.env["DIRECT_URL"],
  },
});
