import { getHomeProfile } from "@/features/users/server/home-profile.query";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    const profile = await getHomeProfile(user.id);

    if (profile?.role === "ADMIN") {
      redirect("/admin");
    }
  }

  redirect("/dashboard");
}
