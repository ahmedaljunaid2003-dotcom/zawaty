"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Crown,
  Gift,
  MapPin,
  Sparkles,
  CheckCircle2,
  Clock,
  ArrowRight,
  Heart,
} from "lucide-react";

interface GiftRevealData {
  order_number: string;
  tracking_token: string;
  status: string;
  gift_message?: string | null;
  sender_name?: string | null;
  recipient_name: string;
  shipping_city: string;
  shipping_address: string;
  delivery_slot?: string | null;
  delivery_date?: string | null;
  ask_recipient_address: number;
  packaging_name_ar?: string | null;
  items: Array<{
    id: string;
    product_name_ar: string;
    quantity: number;
    custom_engraving?: string | null;
    image_url?: string | null;
  }>;
  events: Array<{
    event_type: string;
    note_ar: string;
    created_at: string;
  }>;
}

export default function GiftRevealClient({ gift }: { gift: GiftRevealData }) {
  const [opened, setOpened] = useState(false);
  const [city, setCity] = useState(gift.shipping_city);
  const [address, setAddress] = useState(gift.shipping_address);
  const [needsAddress, setNeedsAddress] = useState(gift.ask_recipient_address === 1);
  const [savingLoc, setSavingLoc] = useState(false);
  const [locSaved, setLocSaved] = useState(false);

  async function handleConfirmLocation(e: React.FormEvent) {
    e.preventDefault();
    setSavingLoc(true);
    try {
      const res = await fetch(`/api/gift/${gift.tracking_token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingCity: city,
          shippingAddress: address,
          deliveryLat: 24.7136,
          deliveryLng: 46.6753,
        }),
      });
      if (res.ok) {
        setNeedsAddress(false);
        setLocSaved(true);
      }
    } finally {
      setSavingLoc(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAF8F5] flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(200,164,97,0.12),transparent_60%)] pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#C8A461]/15 border border-[#C8A461]/40 flex items-center justify-center mx-auto">
            <Crown className="w-6 h-6 text-[#C8A461]" />
          </div>
          <p className="text-xs tracking-[0.25em] text-[#C8A461] uppercase">
            ZAWATY DIGITAL GIFT REVEAL
          </p>
        </div>

        {!opened ? (
          <div className="rounded-3xl border border-[#C8A461]/40 bg-gradient-to-b from-[#141419] to-[#0D0D11] p-8 sm:p-12 text-center space-y-6 shadow-2xl">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#F5DFAA] via-[#C8A461] to-[#7F5D28] mx-auto flex items-center justify-center shadow-xl shadow-[#C8A461]/25 animate-pulse">
              <Gift className="w-9 h-9 text-[#09090B]" />
            </div>

            <div className="space-y-2">
              <p className="text-sm text-[#C8A461]">إهداء خاص لك</p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
                أهلاً {gift.recipient_name}
              </h1>
              <p className="text-sm text-zinc-400">
                أرسل لك{" "}
                <span className="text-[#F5DFAA] font-bold">
                  {gift.sender_name || "محبّ لك"}
                </span>{" "}
                هدية فاخرة عبر دار ذواتي
              </p>
            </div>

            <button
              onClick={() => setOpened(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold px-8 py-4 text-sm hover:brightness-105 transition shadow-xl shadow-[#C8A461]/25 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>افتح بطاقة الهدية الآن</span>
            </button>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#C8A461]/35 bg-[#111115] p-6 sm:p-8 space-y-6 shadow-2xl">
            {/* Gift Card Message + Digital QR Keepsake */}
            <div className="rounded-2xl border border-[#C8A461]/30 bg-gradient-to-br from-[#191610] to-[#0E0D0B] p-6 text-center space-y-3">
              <Heart className="w-6 h-6 text-[#C8A461] mx-auto" />
              <p className="font-serif text-xl sm:text-2xl text-[#F5DFAA] leading-relaxed">
                &ldquo;{gift.gift_message || "هدية محملة بأصدق الأمنيات لك."}&rdquo;
              </p>
              <p className="text-xs text-zinc-400">
                مع خالص المحبة — {gift.sender_name || "مُرسل الهدية"}
              </p>
              <div className="pt-2 flex items-center justify-center gap-3 text-[11px] text-[#C8A461]">
                <span className="px-3 py-1 rounded-full border border-[#C8A461]/30 bg-[#C8A461]/10 font-mono">
                  QR GIFT ID: {gift.tracking_token}
                </span>
              </div>
            </div>

            {/* Items (No Prices Shown) */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-[#C8A461]">محتويات هديتك:</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {gift.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-white/5 p-3 flex items-center gap-3"
                  >
                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.product_name_ar}
                        className="w-14 h-14 rounded-xl object-cover bg-black shrink-0"
                      />
                    )}
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-white">{item.product_name_ar}</p>
                      <p className="text-zinc-400">الكمية: {item.quantity}</p>
                      {item.custom_engraving && (
                        <p className="text-[#F5DFAA]">نقش خاص: {item.custom_engraving}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {gift.packaging_name_ar && (
                <p className="text-xs text-zinc-400">
                  التغليف المختار: <span className="text-white">{gift.packaging_name_ar}</span>
                </p>
              )}
            </div>

            {/* Recipient Location Confirmation if requested */}
            {(needsAddress || locSaved) && (
              <div className="rounded-2xl border border-[#C8A461]/30 bg-black/30 p-5 space-y-3">
                {locSaved ? (
                  <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>تم تأكيد موقع التوصيل بنجاح! سيصلك المندوب في الموعد المحدد.</span>
                  </div>
                ) : (
                  <form onSubmit={handleConfirmLocation} className="space-y-3">
                    <p className="text-xs font-bold text-[#F5DFAA] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      أكد عنوان استلام هديتك بسرية تامة:
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="المدينة"
                        className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="الحي والشارع ورقم المبنى"
                        className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingLoc}
                      className="rounded-xl bg-[#C8A461] text-[#09090B] font-bold text-xs px-5 py-2.5 cursor-pointer"
                    >
                      {savingLoc ? "جاري الحفظ..." : "تأكيد موقع الاستلام"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Delivery Timeline */}
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#C8A461]" />
                  موعد التوصيل: {gift.delivery_date || "اليوم"} ({gift.delivery_slot || "توصيل سريع"})
                </span>
                <span className="font-mono text-[#F5DFAA]">{gift.order_number}</span>
              </div>
              <div className="space-y-1 pt-2 border-t border-white/10">
                {gift.events.map((ev, i) => (
                  <p key={i} className="text-zinc-300">
                    • {ev.note_ar}
                  </p>
                ))}
              </div>
            </div>

            <div className="text-center pt-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-[#C8A461] hover:underline"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>استكشف متجر ذواتي</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
