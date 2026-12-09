import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { adminListAllUsers, adminUpdateUserApproval } from "@/lib/db";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json({ users: adminListAllUsers() });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  try {
    const { userId, approvalStatus, role } = await req.json();
    if (!userId || !["approved", "pending", "suspended"].includes(approvalStatus)) {
      return NextResponse.json({ error: "بيانات التحديث غير صالحة" }, { status: 400 });
    }
    adminUpdateUserApproval(userId, approvalStatus, role);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث حالة الحساب" }, { status: 400 });
  }
}
