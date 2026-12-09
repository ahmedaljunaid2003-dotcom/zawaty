import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import {
  createSecureOrder,
  getUserBySessionId,
  listUserOrders,
  lookupOrder,
} from "@/lib/db";
import { CreateOrderSchema } from "@/lib/validation";

const rateBucket = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, limit = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = await getSessionIdFromCookies();
    const user = sessionId ? getUserBySessionId(sessionId) : null;

    const track = req.nextUrl.searchParams.get("track");
    const phone = req.nextUrl.searchParams.get("phone") || undefined;
    if (track) {
      try {
        const found = lookupOrder(track, phone, user?.id);
        if (!found) {
          return NextResponse.json(
            { error: "لم يتم العثور على طلب بهذا الرقم أو رمز التتبع" },
            { status: 404 }
          );
        }
        return NextResponse.json({ trackedOrder: found });
      } catch (err) {
        if (err instanceof Error && err.message === "PRIVACY_VERIFICATION_REQUIRED") {
          return NextResponse.json(
            { error: "لحماية خصوصيتك، يرجى إدخال آخر 4 أرقام من جوال المستلم للتحقق" },
            { status: 403 }
          );
        }
        throw err;
      }
    }

    if (!user) {
      return NextResponse.json({ orders: [] });
    }

    const orders = listUserOrders(user.id);
    return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Orders GET error:", error);
    return NextResponse.json({ error: "تعذر تحميل الطلبات" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "تم تجاوز الحد المسموح من الطلبات، يرجى المحاولة بعد دقيقة." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = CreateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "بيانات الطلب غير مكتملة أو غير صالحة",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const sessionId = await getSessionIdFromCookies();
    const user = sessionId ? getUserBySessionId(sessionId) : null;

    const result = createSecureOrder({
      ...parsed.data,
      userId: user?.id ?? null,
    });
    return NextResponse.json(result, { status: result.deduplicated ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "حدث خطأ أثناء تأكيد الطلب";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
