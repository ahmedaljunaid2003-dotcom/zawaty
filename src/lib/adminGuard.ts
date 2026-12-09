import { getSessionIdFromCookies } from "@/lib/auth";
import { getUserBySessionId, type UserRecord } from "@/lib/db";

export async function requireAdminUser(): Promise<UserRecord | null> {
  const sessionId = await getSessionIdFromCookies();
  if (!sessionId) return null;
  const user = getUserBySessionId(sessionId);
  if (!user || user.role !== "admin") return null;
  return user;
}
