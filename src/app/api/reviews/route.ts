import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import { createProductReview, getUserBySessionId, listProductReviews } from "@/lib/db";
import { ReviewSchema } from "@/lib/validation";

export async function GET() {
  return NextResponse.json({ reviews: listProductReviews() });
}

export async function POST(req: NextRequest) {
  const sid = await getSessionIdFromCookies();
  const user = sid ? getUserBySessionId(sid) : null;
  if (!user) {
    return NextResponse.json({ error: "يرجى تسجيل الدخول لإضافة تقييم موثق" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات التقييم غير مكتملة" }, { status: 400 });
    }
    const res = createProductReview(user.full_name, parsed.data);
    return NextResponse.json(res, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ التقييم" }, { status: 400 });
  }
}
