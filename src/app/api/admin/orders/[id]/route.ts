import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { adminUpdateOrderStatus } from "@/lib/db";
import { AdminUpdateOrderStatusSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح لك" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = AdminUpdateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "حالة الطلب غير صالحة" }, { status: 400 });
    }
    adminUpdateOrderStatus(id, parsed.data.status, parsed.data.noteAr);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر تحديث حالة الطلب";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
