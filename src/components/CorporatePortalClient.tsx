"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Crown,
  CheckCircle2,
  ArrowRight,
  Printer,
  Sparkles,
} from "lucide-react";

export default function CorporatePortalClient() {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [quantity, setQuantity] = useState(100);
  const [giftTier, setGiftTier] = useState("executive");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{
    id: string;
    estimatedTotalMinor: number;
    discountPercent: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const unitPrice =
    giftTier === "sovereign" ? 950 : giftTier === "executive" ? 550 : 320;
  const discountPct = quantity >= 500 ? 25 : quantity >= 100 ? 20 : 15;
  const estimatedTotal = Math.round(quantity * unitPrice * (1 - discountPct / 100));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/corporate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          contactEmail,
          contactPhone,
          quantity: Number(quantity),
          giftTier,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال الطلب");
        return;
      }
      setSubmitted(data);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAF8F5]">
      <header className="border-b border-white/10 bg-[#0D0D11] px-4 sm:px-8 h-18 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Crown className="w-5 h-5 text-[#C8A461]" />
          <span className="font-serif text-xl font-bold text-[#F5DFAA]">
            ذواتي للشركات والفعاليات (B2B)
          </span>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-zinc-200 hover:border-[#C8A461]"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          العودة للمتجر
        </Link>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12 space-y-10">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C8A461]/15 text-[#F5DFAA] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            خصومات كميات تصل إلى 25% + حفر شعار الشركة
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-white">
            هدايا الشركات وكبار التنفيذيين
          </h1>
          <p className="text-sm text-zinc-400">
            نصمم وننفذ طلبات الشركات والوزارات والفعاليات الكبرى (من 20 حتى 10,000+ هدية) مع
            طباعة وحفر شعاركم وفاتورة ضريبية معتمدة.
          </p>
        </div>

        {submitted ? (
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/20 p-8 text-center space-y-4 max-w-xl mx-auto">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h2 className="font-serif text-2xl font-bold text-white">
              تم استلام طلب عرض السعر بنجاح!
            </h2>
            <p className="text-sm text-zinc-300">
              رقم المرجع: <strong className="font-mono text-[#F5DFAA]">{submitted.id}</strong> •
              خصم الكميات المطبق: <strong>{submitted.discountPercent}%</strong>
            </p>
            <p className="text-lg font-extrabold text-emerald-400">
              القيمة التقديرية: {(submitted.estimatedTotalMinor / 100).toLocaleString()} ر.س
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs text-white cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                طباعة عرض السعر الضريبي
              </button>
              <Link
                href="/"
                className="rounded-xl bg-[#C8A461] text-[#09090B] font-bold px-5 py-2.5 text-xs"
              >
                العودة للمتجر
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid lg:grid-cols-12 gap-8 rounded-3xl border border-white/10 bg-[#111115] p-6 sm:p-8"
          >
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif text-xl font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#C8A461]" />
                بيانات الجهة والطلب
              </h2>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="اسم الشركة أو الجهة *"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="اسم المسؤول *"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="البريد الإلكتروني الرسمي *"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="tel"
                  required
                  placeholder="رقم الجوال *"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">الكمية المطلوبة</label>
                  <input
                    type="number"
                    min={20}
                    max={100000}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value || 20))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">فئة الباقة</label>
                  <select
                    value={giftTier}
                    onChange={(e) => setGiftTier(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
                  >
                    <option value="classic">الباقة الكلاسيكية (320 ر.س/وحدة)</option>
                    <option value="executive">الباقة التنفيذية (550 ر.س/وحدة)</option>
                    <option value="sovereign">الباقة السيادية VIP (950 ر.س/وحدة)</option>
                  </select>
                </div>
              </div>

              <textarea
                rows={3}
                placeholder="ملاحظات الحفر بالليزر، الشعار، أو مواعيد التسليم..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white"
              />

              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#C8A461]/30 bg-black/35 p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-3 text-xs">
                <h3 className="font-serif text-lg font-bold text-[#F5DFAA]">
                  ملخص العرض الفوري
                </h3>
                <div className="flex justify-between text-zinc-400">
                  <span>الكمية:</span>
                  <span className="text-white font-bold">{quantity} هدية</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>سعر الوحدة الأساسي:</span>
                  <span>{unitPrice} ر.س</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>خصم الكميات التلقائي:</span>
                  <span>{discountPct}%</span>
                </div>
                <div className="pt-3 border-t border-white/10 flex justify-between text-base font-extrabold text-[#F5DFAA]">
                  <span>الإجمالي التقديري:</span>
                  <span>{estimatedTotal.toLocaleString("en-US")} ر.س</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3.5 text-sm cursor-pointer"
              >
                {submitting ? "جاري إرسال الطلب..." : "اعتماد طلب الشركات"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
