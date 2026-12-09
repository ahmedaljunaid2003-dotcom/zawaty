import CourierPortalClient from "@/components/CourierPortalClient";
import { getSessionIdFromCookies } from "@/lib/auth";
import { getUserBySessionId } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CourierPage() {
  const sid = await getSessionIdFromCookies();
  const user = sid ? getUserBySessionId(sid) : null;
  return <CourierPortalClient initialUser={user} />;
}
