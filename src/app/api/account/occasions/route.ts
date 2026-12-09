import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import {
  createUserOccasion,
  deleteUserOccasion,
  getUserBySessionId,
  listUserOccasions,
} from "@/lib/db";
import { OccasionReminderSchema } from "@/lib/validation";

export async function GET() {
  const sid = await getSessionIdFromCookies();
  const user = sid ? getUserBySessionId(sid) : null;
  if (!user) return NextResponse.json({ occasions: [] });
  return NextResponse.json({ occasions: listUserOccasions(user.id) });
}

export async function POST(req: NextRequest) {
  const sid = await getSessionIdFromCookies();
  const user = sid ? getUserBySessionId(sid) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = OccasionReminderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات المناسبة غير مكتملة" }, { status: 400 });
    }
    const occasion = createUserOccasion(user.id, parsed.data);
    return NextResponse.json({ occasion }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ المناسبة" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const sid = await getSessionIdFromCookies();
  const user = sid ? getUserBySessionId(sid) : null;
  if (!user) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرف مطلوب" }, { status: 400 });
  deleteUserOccasion(user.id, id);
  return NextResponse.json({ ok: true });
}
