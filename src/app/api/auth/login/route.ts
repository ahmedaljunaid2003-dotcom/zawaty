import { NextRequest, NextResponse } from "next/server";
import { authenticateUser, createSession } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { LoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" },
        { status: 400 }
      );
    }

    const user = authenticateUser(parsed.data.email, parsed.data.password);
    const sessionId = createSession(user.id);
    await setSessionCookie(sessionId);

    return NextResponse.json({ user });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "فشل تسجيل الدخول";
    return NextResponse.json({ error: msg }, { status: 401 });
  }
}
