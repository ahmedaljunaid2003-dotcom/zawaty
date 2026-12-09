import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { listNotificationsLog } from "@/lib/db";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json({ notifications: listNotificationsLog(50) });
}
