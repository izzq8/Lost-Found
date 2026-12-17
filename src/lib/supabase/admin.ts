import "server-only";
import { createClient } from "@supabase/supabase-js";

// Jaga kerahasiaan kunci service role di sisi server.
// Gunakan untuk operasi di server yang memerlukan akses admin.
// - createUser (pendaftaran dengan konfirmasi email otomatis)
// - updateUserById (atur ulang kata sandi)
// - deleteUser (hapus akun)
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
