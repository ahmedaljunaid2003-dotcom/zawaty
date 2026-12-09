import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getSessionIdFromCookies } from "@/lib/auth";
import {
  completeCourierDelivery,
  getUserBySessionId,
  listCourierDeliveries,
} from "@/lib/db";

async function requireCourierOrAdmin() {
  const sid = await getSessionIdFromCookies();
  if (!sid) return null;
  const user = getUserBySessionId(sid);
  if (!user || (user.role !== "courier" && user.role !== "admin")) return null;
  return user;
}

export async function GET() {
  const actor = await requireCourierOrAdmin();
  if (!actor) return NextResponse.json({ error: "غير مصرح للمندوب" }, { status: 403 });
  return NextResponse.json({ deliveries: listCourierDeliveries() });
}

export async function POST(req: NextRequest) {
  const actor = await requireCourierOrAdmin();
  if (!actor) return NextResponse.json({ error: "غير مصرح للمندوب" }, { status: 403 });

  try {
    const formData = await req.formData();
    const orderId = String(formData.get("orderId") || "");
    const file = formData.get("proofPhoto");

    if (!orderId) {
      return NextResponse.json({ error: "معرّف الطلب مطلوب" }, { status: 400 });
    }

    let proofUrl = "/images/hero-gift-box.jpg";
    if (file instanceof File && file.size > 0) {
      const buf = Buffer.from(await file.arrayBuffer());
      if (process.env.VERCEL) {
        proofUrl = `data:${file.type || "image/jpeg"};base64,${buf.toString("base64")}`;
      } else {
        const uploadDir = path.join(process.cwd(), "public", "uploads");
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const filename = `proof-${Date.now()}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
        fs.writeFileSync(path.join(uploadDir, filename), buf);
        proofUrl = `/uploads/${filename}`;
      }
    }

    completeCourierDelivery(orderId, actor.full_name, proofUrl);
    return NextResponse.json({ ok: true, proofUrl });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر توثيق التسليم";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
