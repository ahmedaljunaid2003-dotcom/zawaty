import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminGuard";
import { createCorporateInquiry, listCorporateInquiries } from "@/lib/db";
import { CorporateInquirySchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  return NextResponse.json({ inquiries: listCorporateInquiries() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CorporateInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "يرجى إكمال بيانات طلب الشركات بشكل صحيح" }, { status: 400 });
    }
    const result = createCorporateInquiry(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر إرسال طلب الشركات" }, { status: 400 });
  }
}
