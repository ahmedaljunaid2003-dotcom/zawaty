import { NextResponse } from "next/server";
import { getSessionIdFromCookies } from "@/lib/auth";
import { getUserBySessionId } from "@/lib/db";

export async function GET() {
  try {
    const sessionId = await getSessionIdFromCookies();
    if (!sessionId) {
      return NextResponse.json({ user: null });
    }
    const user = getUserBySessionId(sessionId);
    return NextResponse.json({ user }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ user: null });
  }
}
