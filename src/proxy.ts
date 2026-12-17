import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Rute tanpa autentikasi
const publicRoutes = ["/login", "/register", "/forgot-password"];
const authCallbackRoutes = ["/auth/reset-password/callback"];
// Rute khusus admin
const adminRoutes = ["/admin"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });

  // Buat klien Supabase di proxy.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Perbarui sesi yang kedaluwarsa.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Endpoint memeriksa sesi sendiri agar kesalahan selalu dikirim sebagai JSON.
  if (pathname.startsWith("/api/") || authCallbackRoutes.some((r) => pathname.startsWith(r))) {
    return response;
  }

  // 1. Alihkan pengguna yang sudah masuk dari rute publik ke dasbor
  if (publicRoutes.some((r) => pathname.startsWith(r))) {
    if (user) {
      const role = user.user_metadata?.role;
      const target = role === "ADMIN" ? "/admin" : "/dashboard";
      return NextResponse.redirect(new URL(target, request.url));
    }
    return response;
  }

  // 2. Alihkan pengguna yang belum masuk dari rute terlindungi ke halaman masuk
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Periksa peran dari user_metadata untuk rute admin
  if (adminRoutes.some((r) => pathname.startsWith(r))) {
    const role = user.user_metadata?.role;
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
