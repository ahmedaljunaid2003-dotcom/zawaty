import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionIdFromCookies } from "@/lib/auth";
import { deleteSession } from "@/lib/db";

export async function POST() {
  try {
    const sessionId = await getSessionIdFromCookies();
    if (sessionId) {
      deleteSession(sessionId);
    }
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
