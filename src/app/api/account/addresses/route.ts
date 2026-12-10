import { NextRequest, NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import {
  deleteCustomerAddress,
  getUserBySessionId,
  listCustomerAddresses,
  upsertCustomerAddress,
} from "@/lib/db";
import { CustomerAddressSchema } from "@/lib/validation";

export async function GET() {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً" }, { status: 401 });
  return NextResponse.json({ addresses: listCustomerAddresses(user.id) });
}

export async function POST(req: NextRequest) {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = CustomerAddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "بيانات العنوان غير صالحة", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const address = upsertCustomerAddress(user.id, parsed.data);
    return NextResponse.json({ address, addresses: listCustomerAddresses(user.id) }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر حفظ العنوان";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const sessionId = await getSessionIdFromCookies();
  const user = sessionId ? getUserBySessionId(sessionId) : null;
  if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "معرف العنوان مطلوب" }, { status: 400 });
  deleteCustomerAddress(user.id, id);
  return NextResponse.json({ addresses: listCustomerAddresses(user.id) });
}
