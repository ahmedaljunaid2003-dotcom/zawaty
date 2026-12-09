import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { adminCreateProduct, listCatalog } from "@/lib/db";
import { AdminCreateProductSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح لك بالوصول" }, { status: 403 });
  }
  const { products, categories, occasions } = listCatalog();
  return NextResponse.json({ products, categories, occasions });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح لك بإضافة المنتجات" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = AdminCreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "بيانات المنتج غير صالحة", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const product = adminCreateProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر إضافة المنتج";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
