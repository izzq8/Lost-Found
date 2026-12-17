import { usersList } from "@/features/users/schemas/list.schema";
import { requireAdmin } from "@/server/auth/guard";
import AdminUsersClient from "@/features/users/components/admin/admin-users-client";
import { getAdminUsersList } from "@/features/users/server/admin-users.query";

export const metadata = { title: "Manajemen Pengguna — LostFound SMKFN" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    role?: string;
    jabatan?: string;
  }>;
}) {
  const { user } = await requireAdmin();
  const parsed = usersList.safeParse(await searchParams);
  const params = parsed.success ? parsed.data : {};

  const result = await getAdminUsersList(params);

  return <AdminUsersClient initial={result} currentUserId={user.id} />;
}
