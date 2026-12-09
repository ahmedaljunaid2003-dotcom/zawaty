import { NextRequest, NextResponse } from "next/server";
import { getGiftRevealByToken, updateRecipientLocationByToken } from "@/lib/db";
import { RecipientLocationUpdateSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const gift = getGiftRevealByToken(token);
  if (!gift) {
    return NextResponse.json({ error: "رابط الهدية غير موجود" }, { status: 404 });
  }
  return NextResponse.json({ gift });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const body = await req.json();
    const parsed = RecipientLocationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الموقع غير صالحة" }, { status: 400 });
    }
    updateRecipientLocationByToken(token, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر تحديث الموقع";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
