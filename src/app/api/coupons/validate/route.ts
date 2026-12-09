import { NextRequest, NextResponse } from "next/server";
import { validateCouponForSubtotal } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotalMinor } = await req.json();
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "يرجى إدخال كود الخصم" }, { status: 400 });
    }
    const result = validateCouponForSubtotal(code, Number(subtotalMinor || 0));
    return NextResponse.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "كود الخصم غير صالح";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
