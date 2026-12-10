import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { adminListAllUsers, adminUpdateUserApproval } from "@/lib/db";
import { AdminUpdateUserSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json({ users: adminListAllUsers() });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = AdminUpdateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات التحديث غير صالحة" }, { status: 400 });
    }
    const { userId, approvalStatus, role, loyaltyPoints, customerTier, adminNotes } = parsed.data;
    adminUpdateUserApproval(userId, approvalStatus, role, {
      loyaltyPoints,
      customerTier,
      adminNotes,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر تحديث حالة الحساب";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
