import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { adminDeleteProduct, adminUpdateProduct } from "@/lib/db";
import { AdminUpdateProductSchema } from "@/lib/validation";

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
    const parsed = AdminUpdateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات التحديث غير صالحة" }, { status: 400 });
    }
    adminUpdateProduct(id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر تحديث المنتج";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح لك" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const res = adminDeleteProduct(id);
    return NextResponse.json(res);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر حذف المنتج";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
