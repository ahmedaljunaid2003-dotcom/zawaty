import AdminDashboard from "@/components/AdminDashboard";
import { getSessionIdFromCookies } from "@/lib/auth";
import { getUserBySessionId, listCatalog } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  const { categories, occasions } = listCatalog();

  return (
    <AdminDashboard
      initialUser={user}
      categories={categories}
      occasions={occasions}
    />
  );
}
