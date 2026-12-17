import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Ganti pola pengecualian bawaan eslint-config-next.
  {
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/features/*/{components,client,hooks}/**/*.{ts,tsx}",
      "src/hooks/**/*.{ts,tsx}",
      "src/lib/http/**/*.ts",
      "src/lib/supabase/client.ts",
    ],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            regex: "(^@prisma/|(^|/)(server/|lib/supabase/(server|admin)$))(?!(login|register|forgot-password|reset-password)\\.action$)",
            allowTypeImports: true,
            message: "Gunakan klien API fitur. Hanya aksi autentikasi dan impor tipe yang diizinkan.",
          },
          {
            regex: "(^|/)app/",
            message: "Impor komponen dari fitur atau komponen bersama, bukan dari rute.",
          },
        ],
      }],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["@prisma/*", "@/server/database/*", "@/app/*"],
          allowTypeImports: true,
          message: "Gunakan kueri atau layanan fitur dan hindari ketergantungan antarhalaman.",
        }],
      }],
    },
  },
  globalIgnores([
    // Pola pengecualian bawaan eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
