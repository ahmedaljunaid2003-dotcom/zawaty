import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import {
  adminCreateCoupon,
  adminDeleteCoupon,
  adminListCoupons,
  adminToggleCouponActive,
} from "@/lib/db";
import { AdminCreateCouponSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json({ coupons: adminListCoupons() });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = AdminCreateCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الكوبون غير صالحة" }, { status: 400 });
    }
    const coupon = adminCreateCoupon(parsed.data);
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر إنشاء الكوبون";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const { id, isActive } = await req.json();
  if (!id) return NextResponse.json({ error: "معرّف الكوبون مطلوب" }, { status: 400 });
  adminToggleCouponActive(id, Boolean(isActive));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "معرّف الكوبون مطلوب" }, { status: 400 });
  adminDeleteCoupon(id);
  return NextResponse.json({ ok: true });
}
