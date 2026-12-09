import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { adminListAllOrders, getAdminDashboardStats } from "@/lib/db";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح لك بالوصول" }, { status: 403 });
  }
  const orders = adminListAllOrders();
  const stats = getAdminDashboardStats();
  return NextResponse.json({ orders, stats }, { headers: { "Cache-Control": "no-store" } });
}
