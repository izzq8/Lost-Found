import { requireAuth } from "@/server/auth/guard";
import { ProfileView } from "@/features/users/components/profile-view";

export const metadata = {
  title: "Profil Saya — LostFound SMKFN",
};

export default async function ProfilePage() {
  const { profile } = await requireAuth();

  return <ProfileView profile={profile} />;
}
