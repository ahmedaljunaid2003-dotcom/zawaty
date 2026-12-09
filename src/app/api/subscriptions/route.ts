import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import { createGiftSubscription, getUserBySessionId } from "@/lib/db";
import { SubscriptionSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الاشتراك غير مكتملة" }, { status: 400 });
    }
    const sid = await getSessionIdFromCookies();
    const user = sid ? getUserBySessionId(sid) : null;
    const sub = createGiftSubscription(user?.id ?? null, parsed.data);
    return NextResponse.json({ subscription: sub }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر تفعيل الاشتراك" }, { status: 400 });
  }
}
