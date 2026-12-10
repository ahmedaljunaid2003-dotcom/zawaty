import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import { getUserBySessionId, listCustomerWishlist, toggleCustomerWishlist } from "@/lib/db";

export async function GET() {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ wishlist: [] });
  return NextResponse.json({ wishlist: listCustomerWishlist(user.id) });
}

export async function POST(req: NextRequest) {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول لحفظ المفضلة في حسابك" }, { status: 401 });

  try {
    const { productId } = await req.json();
    if (!productId || typeof productId !== "string") {
      return NextResponse.json({ error: "معرف المنتج مطلوب" }, { status: 400 });
    }
    const res = toggleCustomerWishlist(user.id, productId);
    return NextResponse.json(res);
  } catch {
    return NextResponse.json({ error: "تعذر تحديث المفضلة" }, { status: 400 });
  }
}
