import { NextResponse } from "next/server";
import { listCatalog, listPublicCoupons } from "@/lib/db";

export async function GET() {
  try {
    const catalog = listCatalog();
    const coupons = listPublicCoupons();
    return NextResponse.json(
      { ...catalog, coupons },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Catalog API error:", error);
    return NextResponse.json(
      { error: "تعذر تحميل كتالوج المنتجات حالياً" },
      { status: 500 }
    );
  }
}
