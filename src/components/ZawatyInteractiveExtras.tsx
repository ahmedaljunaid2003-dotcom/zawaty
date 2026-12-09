"use client";

import React, { useState } from "react";
import {
  Sparkles,
  PackagePlus,
  MapPin,
  MessageCircle,
  Send,
  X,
  Plus,
  Check,
  Wand2,
} from "lucide-react";
import type { OccasionRecord, ProductRecord } from "@/lib/db";

export function GiftConciergeAndBoxSection({
  products,
  occasions,
  formatPrice,
  onAddProduct,
  onAddBundle,
}: {
  products: ProductRecord[];
  occasions: OccasionRecord[];
  formatPrice: (minor: number) => string;
  onAddProduct: (p: ProductRecord) => void;
  onAddBundle: (items: ProductRecord[]) => void;
}) {
  // AI Concierge State
  const [conciergeOccasion, setConciergeOccasion] = useState("vip");
  const [conciergeBudget, setConciergeBudget] = useState<"all" | "mid" | "lux">("all");
  const [showConciergeResults, setShowConciergeResults] = useState(false);

  // Build-Your-Own Box State
  const [boxItems, setBoxItems] = useState<ProductRecord[]>([]);

  const recommended = products
    .filter((p) => {
      const occMatch = conciergeOccasion === "all" || p.occasion_slug === conciergeOccasion;
      const budgetMatch =
        conciergeBudget === "all"
          ? true
          : conciergeBudget === "mid"
          ? p.price_minor <= 70000
          : p.price_minor > 60000;
      return occMatch && budgetMatch;
    })
    .slice(0, 3);

  const fallbackRecommended =
    recommended.length > 0 ? recommended : products.slice(0, 3);

  function toggleBoxItem(p: ProductRecord) {
    setBoxItems((prev) =>
      prev.some((x) => x.id === p.id)
        ? prev.filter((x) => x.id !== p.id)
        : prev.length < 4
        ? [...prev, p]
        : prev
    );
  }

  const boxTotalMinor = boxItems.reduce((sum, p) => sum + p.price_minor, 0);

  return (
    <section
      id="creative-studio"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-2 gap-8 w-full"
    >
      {/* 1. AI Gift Concierge */}
      <div className="rounded-3xl border border-[#C8A461]/30 bg-gradient-to-br from-[#141419] to-[#0D0D10] p-6 sm:p-8 flex flex-col justify-between space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#C8A461] font-semibold">
            <Wand2 className="w-4 h-4" />
            مستشار الهدايا الذكي (AI Concierge)
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
            محتار في اختيار الهدية المثالية؟
          </h3>
          <p className="text-xs text-zinc-400">
            حدد المناسبة والميزانية، وسيرشح لك ذواتي أفضل 3 هدايا تليق بالمُهدى إليه.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">المناسبة</label>
            <select
              value={conciergeOccasion}
              onChange={(e) => {
                setConciergeOccasion(e.target.value);
                setShowConciergeResults(true);
              }}
              className="w-full bg-[#1B1B22] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
            >
              {occasions.map((o) => (
                <option key={o.id} value={o.slug}>
                  {o.name_ar}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">الميزانية</label>
            <select
              value={conciergeBudget}
              onChange={(e) => {
                setConciergeBudget(e.target.value as "all" | "mid" | "lux");
                setShowConciergeResults(true);
              }}
              className="w-full bg-[#1B1B22] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
            >
              <option value="all">جميع الميزانيات</option>
              <option value="mid">حتى 700 ر.س</option>
              <option value="lux">فوق 600 ر.س (نخبة VIP)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowConciergeResults(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C8A461]/20 border border-[#C8A461]/40 text-[#F5DFAA] font-bold text-xs py-2.5 hover:bg-[#C8A461]/30 transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>اعرض ترشيحات ذواتي الذكية</span>
        </button>

        {showConciergeResults && (
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            {fallbackRecommended.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/5 p-2.5 border border-white/10"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={p.image_url}
                    alt={p.name_ar}
                    className="w-11 h-11 rounded-lg object-cover bg-black shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{p.name_ar}</p>
                    <p className="text-[11px] text-[#F5DFAA]">{formatPrice(p.price_minor)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAddProduct(p)}
                  className="shrink-0 rounded-lg bg-[#C8A461] text-[#09090B] font-bold text-[11px] px-3 py-1.5 cursor-pointer"
                >
                  اختيار
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Build-Your-Own Gift Box */}
      <div className="rounded-3xl border border-white/10 bg-[#111115] p-6 sm:p-8 flex flex-col justify-between space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#C8A461] font-semibold">
            <PackagePlus className="w-4 h-4" />
            صمّم صندوقك بنفسك (Build Your Box)
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
            جمّع هديتك بلمستك الخاصة
          </h3>
          <p className="text-xs text-zinc-400">
            اختر حتى 4 منتجات ليتم تنسيقها معاً داخل صندوق ذواتي الفاخر.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {products.slice(0, 6).map((p) => {
            const selected = boxItems.some((x) => x.id === p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleBoxItem(p)}
                className={`rounded-xl p-2.5 border text-right transition flex flex-col gap-1.5 cursor-pointer ${
                  selected
                    ? "border-[#C8A461] bg-[#C8A461]/15"
                    : "border-white/10 bg-white/5 hover:border-white/25"
                }`}
              >
                <div className="flex items-center justify-between">
                  <img
                    src={p.image_url}
                    alt={p.name_ar}
                    className="w-8 h-8 rounded-lg object-cover bg-black"
                  />
                  {selected ? (
                    <Check className="w-4 h-4 text-[#F5DFAA]" />
                  ) : (
                    <Plus className="w-4 h-4 text-zinc-500" />
                  )}
                </div>
                <p className="text-[11px] font-bold text-white line-clamp-1">{p.name_ar}</p>
                <p className="text-[10px] text-[#F5DFAA]">{formatPrice(p.price_minor)}</p>
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="text-xs">
            <span className="text-zinc-400">المختار ({boxItems.length}/4): </span>
            <span className="font-extrabold text-[#F5DFAA]">
              {formatPrice(boxTotalMinor)}
            </span>
          </div>
          <button
            type="button"
            disabled={boxItems.length === 0}
            onClick={() => {
              onAddBundle(boxItems);
              setBoxItems([]);
            }}
            className="rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-bold text-xs px-5 py-2.5 disabled:opacity-40 cursor-pointer"
          >
            أضف الصندوق المخصص للسلة
          </button>
        </div>
      </div>
    </section>
  );
}

export function InteractiveLocationPin({
  city,
  lat,
  lng,
  onSelect,
}: {
  city: string;
  lat: number;
  lng: number;
  onSelect: (lat: number, lng: number, label: string) => void;
}) {
  const [pinPos, setPinPos] = useState({ x: 52, y: 46 });

  function handleMapClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setPinPos({ x: xPct, y: yPct });
    const newLat = Number((24.65 + (50 - yPct) * 0.004).toFixed(4));
    const newLng = Number((46.62 + (xPct - 50) * 0.004).toFixed(4));
    onSelect(newLat, newLng, `${city} (${newLat}, ${newLng})`);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-zinc-400">
        <span className="flex items-center gap-1 text-[#C8A461]">
          <MapPin className="w-3.5 h-3.5" />
          انقر على الخريطة لتحديد نقطة التوصيل بدقة:
        </span>
        <span className="font-mono text-[10px] text-zinc-400" dir="ltr">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </div>
      <div
        onClick={handleMapClick}
        className="relative h-28 rounded-xl border border-[#C8A461]/30 bg-[#0B0E14] overflow-hidden cursor-crosshair select-none"
      >
        {/* Stylized City Grid */}
        <svg className="w-full h-full opacity-35" viewBox="0 0 400 120" preserveAspectRatio="none">
          <path d="M0 30 H400 M0 60 H400 M0 90 H400 M80 0 V120 M160 0 V120 M240 0 V120 M320 0 V120" stroke="#C8A461" strokeWidth="0.6" strokeDasharray="3 3" />
          <path d="M0 100 Q150 50 400 20" stroke="#F5DFAA" strokeWidth="1.5" fill="none" />
          <path d="M40 0 Q180 70 360 120" stroke="#3B82F6" strokeWidth="1.2" fill="none" />
        </svg>
        <div
          className="absolute -translate-x-1/2 -translate-y-full transition-all duration-150"
          style={{ left: `${pinPos.x}%`, top: `${pinPos.y}%` }}
        >
          <div className="w-6 h-6 rounded-full bg-[#C8A461] text-[#09090B] flex items-center justify-center shadow-lg shadow-[#C8A461]/50">
            <MapPin className="w-3.5 h-3.5" />
          </div>
        </div>
        <span className="absolute bottom-1.5 right-2.5 text-[10px] bg-black/70 px-2 py-0.5 rounded text-zinc-300">
          خريطة {city} التفاعلية
        </span>
      </div>
    </div>
  );
}

export function ConciergeChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Array<{ from: "bot" | "user"; text: string }>>([
    {
      from: "bot",
      text: "أهلاً بك في ذواتي! أنا مستشارك الفوري لتنسيق الهدايا والطلبات الخاصة. كيف أساعدك اليوم؟",
    },
  ]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages((prev) => [
      ...prev,
      { from: "user", text: userMsg },
      {
        from: "bot",
        text: "تم استلام رسالتك بنجاح! يمكنك أيضاً استخدام كود ZAWATY20 للحصول على خصم 20%، أو مراسلتنا مباشرة عبر واتساب لتنسيق الطلبات الخاصة.",
      },
    ]);
    setInput("");
  }

  return (
    <div className="fixed bottom-5 left-5 z-40">
      {open ? (
        <div className="w-80 rounded-3xl border border-[#C8A461]/40 bg-[#111115] shadow-2xl overflow-hidden flex flex-col">
          <div className="p-4 bg-gradient-to-r from-[#1A1710] to-[#111115] border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#C8A461]" />
              <span className="text-xs font-bold text-[#F5DFAA]">خدمة كبار العملاء — ذواتي</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3.5 space-y-2.5 max-h-64 overflow-y-auto text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-2xl p-2.5 max-w-[88%] ${
                  m.from === "bot"
                    ? "bg-white/5 text-zinc-200 ml-auto"
                    : "bg-[#C8A461] text-[#09090B] font-medium mr-auto"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <div className="px-3.5 pb-2">
            <a
              href="https://wa.me/967777056495?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20%D8%B0%D9%88%D8%A7%D8%AA%D9%8A%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D9%87%D8%AF%D9%8A%D8%A9"
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold py-2 hover:bg-emerald-600/30 transition"
            >
              تواصل مباشر عبر واتساب (777056495) ↗
            </a>
          </div>
          <form onSubmit={handleSend} className="p-2.5 border-t border-white/10 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب استفسارك..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#C8A461]"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-[#C8A461] text-[#09090B] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#C8A461] to-[#9E7B3B] text-[#09090B] font-extrabold text-xs px-4 py-3 shadow-2xl shadow-[#C8A461]/30 hover:brightness-110 transition cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span>تواصل ومساعدة</span>
        </button>
      )}
    </div>
  );
}

export interface ReviewItem {
  id: string;
  product_id: string;
  product_name_ar: string;
  author_name: string;
  rating: number;
  comment_ar: string;
  photo_url: string | null;
}

export function SubscriptionsAndReviewsSection({
  reviews,
  formatPrice,
  lang,
}: {
  reviews: ReviewItem[];
  formatPrice: (minor: number) => string;
  lang: "ar" | "en";
}) {
  const [selectedPlan, setSelectedPlan] = useState<
    "monthly_oud_roses" | "weekly_hospitality" | "quarterly_vip"
  >("monthly_oud_roses");
  const [subName, setSubName] = useState("");
  const [subPhone, setSubPhone] = useState("");
  const [subCity, setSubCity] = useState("الرياض");
  const [subDone, setSubDone] = useState<string | null>(null);

  const plans = [
    {
      code: "monthly_oud_roses" as const,
      titleAr: "اشتراك الورد والعود الشهري",
      titleEn: "Monthly Oud & Roses",
      priceMinor: 69000,
      descAr: "باقة ورد طبيعي وعود فاخر تصلك أو تصل لمن تحب أول كل شهر.",
    },
    {
      code: "weekly_hospitality" as const,
      titleAr: "اشتراك الضيافة البلجيكية الأسبوعي",
      titleEn: "Weekly Belgian Pralines",
      priceMinor: 42000,
      descAr: "تشكيلة شوكولاتة طازجة أسبوعياً للمجالس والمناسبات.",
    },
    {
      code: "quarterly_vip" as const,
      titleAr: "اشتراك النخبة الموسمي",
      titleEn: "Quarterly VIP Trunk",
      priceMinor: 185000,
      descAr: "صندوق ذواتي السيادي كل 3 أشهر بإصدار موسمي حصري.",
    },
  ];

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planCode: selectedPlan,
        recipientName: subName,
        recipientPhone: subPhone,
        shippingCity: subCity,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSubDone(`تم تفعيل ${data.subscription.planTitleAr} بنجاح!`);
      setSubName("");
      setSubPhone("");
    }
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14 w-full">
      {/* Luxury Subscriptions */}
      <div className="rounded-3xl border border-[#C8A461]/25 bg-gradient-to-br from-[#13120E] to-[#0B0B0E] p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs font-bold text-[#C8A461] uppercase tracking-wider">
            {lang === "ar" ? "اشتراكات ذواتي الدورية" : "ZAWATY GIFT SUBSCRIPTIONS"}
          </span>
          <h3 className="font-serif text-2xl sm:text-4xl font-bold text-white">
            {lang === "ar"
              ? "اجعل الفخامة عادة شهرية متجددة"
              : "Recurring Luxury Gifting"}
          </h3>
          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {plans.map((pl) => (
              <button
                key={pl.code}
                type="button"
                onClick={() => setSelectedPlan(pl.code)}
                className={`rounded-2xl p-4 border text-right transition space-y-1.5 cursor-pointer ${
                  selectedPlan === pl.code
                    ? "border-[#C8A461] bg-[#C8A461]/15"
                    : "border-white/10 bg-white/5 hover:border-white/25"
                }`}
              >
                <p className="text-xs font-bold text-white">
                  {lang === "ar" ? pl.titleAr : pl.titleEn}
                </p>
                <p className="text-sm font-extrabold text-[#F5DFAA]">
                  {formatPrice(pl.priceMinor)}
                </p>
                <p className="text-[11px] text-zinc-400 leading-snug">{pl.descAr}</p>
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSubscribe}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-black/40 p-5 space-y-3"
        >
          <p className="text-xs font-bold text-[#F5DFAA]">
            {lang === "ar" ? "تفعيل اشتراك جديد:" : "Activate Subscription:"}
          </p>
          <input
            type="text"
            required
            placeholder={lang === "ar" ? "اسم المستلم *" : "Recipient Name *"}
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="tel"
              required
              placeholder={lang === "ar" ? "الجوال *" : "Phone *"}
              value={subPhone}
              onChange={(e) => setSubPhone(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder={lang === "ar" ? "المدينة *" : "City *"}
              value={subCity}
              onChange={(e) => setSubCity(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
          </div>
          {subDone && <p className="text-xs text-emerald-400 font-bold">{subDone}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3 text-xs cursor-pointer"
          >
            {lang === "ar" ? "تأكيد الاشتراك الدوري" : "Subscribe Now"}
          </button>
        </form>
      </div>

      {/* Verified Customer Photo Reviews */}
      {reviews.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs text-[#C8A461] font-semibold mb-1">
                {lang === "ar" ? "تجارب موثقة بالصور" : "VERIFIED PHOTO REVIEWS"}
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                {lang === "ar" ? "ماذا قال عملاء ذواتي؟" : "Loved by Our VIP Clients"}
              </h3>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="rounded-3xl border border-white/10 bg-[#111115] overflow-hidden flex flex-col"
              >
                {rev.photo_url && (
                  <img
                    src={rev.photo_url}
                    alt={rev.product_name_ar}
                    className="w-full h-44 object-cover"
                  />
                )}
                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#F5DFAA]">{rev.author_name}</span>
                      <span className="text-[#C8A461]">{"★".repeat(rev.rating)}</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      &ldquo;{rev.comment_ar}&rdquo;
                    </p>
                  </div>
                  <p className="text-[11px] text-zinc-500 pt-2 border-t border-white/10">
                    المنتج: {rev.product_name_ar} • عميل موثق ✓
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Department Contact Directory */}
      <div className="rounded-3xl border border-white/10 bg-[#111115] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#C8A461] font-semibold">
              {lang === "ar" ? "تواصل مباشر مع الأقسام" : "DEPARTMENT CONCIERGE"}
            </p>
            <h3 className="font-serif text-2xl font-bold text-white">
              {lang === "ar"
                ? "تواصل مع القسم المختص عبر واتساب (777056495)"
                : "Direct WhatsApp Concierge (777056495)"}
            </h3>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { title: "قسم الهدايا والتنسيق", sub: "تخصيص الصناديق والبطاقات" },
            { title: "قسم العطور والعود الملكي", sub: "استشارات العود والنقش" },
            { title: "قسم الشركات والفعاليات", sub: "طلبات الكميات والشعارات" },
            { title: "قسم التوصيل والمناديب", sub: "متابعة المواعيد والمواقع" },
          ].map((dept) => (
            <a
              key={dept.title}
              href={`https://wa.me/967777056495?text=${encodeURIComponent(
                `مرحباً ذواتي، أرغب بالتواصل مع ${dept.title}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-white/10 bg-white/5 p-4 hover:border-[#C8A461]/60 transition space-y-1 block"
            >
              <p className="text-xs font-bold text-[#F5DFAA]">{dept.title} ↗</p>
              <p className="text-[11px] text-zinc-400">{dept.sub}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
