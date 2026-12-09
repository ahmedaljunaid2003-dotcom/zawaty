import { NextRequest, NextResponse } from "next/server";
import { createSession, registerUser } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { RegisterSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "بيانات التسجيل غير صالحة", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const user = registerUser(parsed.data);

    // Only customers are activated immediately; couriers and managers require General Manager approval
    if (user.approval_status === "pending") {
      return NextResponse.json(
        {
          pendingApproval: true,
          message:
            "تم تسجيل طلبك بنجاح! لا يمكن فتح حساب المندوب أو المشرف إلا بعد موافقة المدير العام.",
        },
        { status: 201 }
      );
    }

    const sessionId = createSession(user.id);
    await setSessionCookie(sessionId);

    return NextResponse.json({ user, pendingApproval: false }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر إنشاء الحساب";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
