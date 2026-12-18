import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import AdminPanel from "@/components/admin/AdminPanel";
import { getSessionUserFromCookie } from "@/lib/users";
import { TOKEN_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Checked on the server so non-admins get a plain 404, never the admin UI. */
export default async function AdminPage() {
  const user = getSessionUserFromCookie((await cookies()).get(TOKEN_NAME)?.value);
  if (!user?.is_admin) notFound();
  return <AdminPanel />;
}
