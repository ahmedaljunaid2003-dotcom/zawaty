import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import { getUserBySessionId, updateUserProfile } from "@/lib/db";
import { CustomerProfileUpdateSchema } from "@/lib/validation";

export async function GET() {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً" }, { status: 401 });
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = CustomerProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "بيانات الملف الشخصي غير صالحة", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const updated = updateUserProfile(user.id, parsed.data);
    return NextResponse.json({ user: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر حفظ البيانات";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
