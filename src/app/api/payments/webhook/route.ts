import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";

const WEBHOOK_SECRET =
  process.env.ZAWATY_PAYMENT_WEBHOOK_SECRET || "zawaty-payment-webhook-secret-2026";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-zawaty-signature") || "";

    const expected = crypto
      .createHmac("sha256", WEBHOOK_SECRET)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expected, "utf8");

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json(
        { error: "Invalid payment webhook signature" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);
    return NextResponse.json({ verified: true, event: payload.event || "payment.succeeded" });
  } catch {
    return NextResponse.json({ error: "Malformed webhook payload" }, { status: 400 });
  }
}
