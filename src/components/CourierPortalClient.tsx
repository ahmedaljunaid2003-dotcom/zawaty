"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  MapPin,
  Phone,
  Camera,
  CheckCircle2,
  LogOut,
  Clock,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import type { UserRecord } from "@/lib/db";

interface CourierOrder {
  id: string;
  order_number: string;
  tracking_token: string;
  status: string;
  recipient_name: string;
  recipient_phone: string;
  shipping_city: string;
  shipping_address: string;
  delivery_slot?: string | null;
  delivery_date?: string | null;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
  delivery_proof_url?: string | null;
  delivered_at?: string | null;
}

export default function CourierPortalClient({
  initialUser,
}: {
  initialUser: UserRecord | null;
}) {
  const [user, setUser] = useState<UserRecord | null>(initialUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<CourierOrder[]>([]);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadDeliveries = useCallback(async () => {
    const res = await fetch("/api/courier/deliver");
    if (res.ok) {
      const data = await res.json();
      setDeliveries(data.deliveries ?? []);
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === "courier" || user.role === "admin")) {
      loadDeliveries();
    }
  }, [user, loadDeliveries]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "بيانات الدخول غير صحيحة");
      return;
    }
    if (data.user.role !== "courier" && data.user.role !== "admin") {
      setAuthError("هذا الحساب غير مخوّل لدخول بوابة المناديب");
      return;
    }
    setUser(data.user);
  }

  async function handleDeliverWithPhoto(orderId: string, file?: File) {
    setUploadingId(orderId);
    try {
      const fd = new FormData();
      fd.append("orderId", orderId);
      if (file) fd.append("proofPhoto", file);

      const res = await fetch("/api/courier/deliver", { method: "POST", body: fd });
      if (res.ok) {
        setToast("تم توثيق التسليم بالصورة وإرسال إشعار للعميل!");
        setTimeout(() => setToast(null), 4000);
        await loadDeliveries();
      }
    } finally {
      setUploadingId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  if (!user || (user.role !== "courier" && user.role !== "admin")) {
    return (
      <div className="min-h-screen bg-[#09090B] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#C8A461]/30 bg-[#111115] p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#C8A461]/15 border border-[#C8A461]/40 flex items-center justify-center mx-auto">
              <Truck className="w-7 h-7 text-[#C8A461]" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-[#F5DFAA]">بوابة مناديب ذواتي</h1>
            <p className="text-xs text-zinc-400">
              تسجيل دخول فريق التوصيل المعتمد لإدارة التسليمات وتوثيقها بالصورة
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              required
              placeholder="البريد الإلكتروني للمندوب"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#C8A461]"
            />
            <input
              type="password"
              required
              placeholder="كلمة المرور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#C8A461]"
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3.5 text-sm cursor-pointer"
            >
              دخول بوابة التوصيل
            </button>
          </form>

          <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-zinc-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C8A461] shrink-0" />
            <span>دخول محمي ومقتصر على مناديب ذواتي المعتمدين.</span>
          </div>

          <Link href="/" className="flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-white">
            <ArrowRight className="w-3.5 h-3.5" />
            العودة للمتجر
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-white">
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 rounded-2xl border border-emerald-500/40 bg-[#111115] px-5 py-3 text-xs text-emerald-300 shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <header className="border-b border-white/10 bg-[#0D0D11] px-4 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Truck className="w-5 h-5 text-[#C8A461]" />
          <h1 className="font-serif text-lg font-bold text-[#F5DFAA]">
            بوابة التوصيل — {user.full_name}
          </h1>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-950/20 px-3.5 py-1.5 text-xs text-red-300 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          خروج
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-4">
        <h2 className="font-serif text-2xl font-bold text-white">
          مهام التوصيل ({deliveries.length})
        </h2>

        {deliveries.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#111115] p-12 text-center text-zinc-400 text-sm">
            لا توجد طلبات توصيل حالياً.
          </div>
        ) : (
          <div className="grid gap-4">
            {deliveries.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl border border-white/10 bg-[#111115] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#F5DFAA] text-sm">
                      {d.order_number}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        d.status === "delivered"
                          ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/30"
                          : "bg-amber-950/60 text-[#F5DFAA] border border-[#C8A461]/30"
                      }`}
                    >
                      {d.status === "delivered" ? "تم التسليم ✓" : d.status}
                    </span>
                  </div>
                  <p className="text-white font-bold text-sm">{d.recipient_name}</p>
                  <p className="text-zinc-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#C8A461]" />
                    <span dir="ltr">{d.recipient_phone}</span>
                  </p>
                  <p className="text-zinc-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C8A461]" />
                    {d.shipping_city} — {d.shipping_address}
                    {d.delivery_lat && d.delivery_lng && (
                      <span className="font-mono text-[10px] text-zinc-500" dir="ltr">
                        ({d.delivery_lat}, {d.delivery_lng})
                      </span>
                    )}
                  </p>
                  <p className="text-zinc-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#C8A461]" />
                    {d.delivery_date} • {d.delivery_slot}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  {d.status === "delivered" ? (
                    d.delivery_proof_url && (
                      <a
                        href={d.delivery_proof_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-4 py-2 text-xs text-emerald-300"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        عرض صورة إثبات التسليم
                      </a>
                    )
                  ) : (
                    <>
                      <label className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C8A461]/40 bg-[#C8A461]/15 text-[#F5DFAA] font-bold text-xs px-4 py-2.5 cursor-pointer hover:bg-[#C8A461]/25">
                        <Camera className="w-4 h-4" />
                        <span>
                          {uploadingId === d.id
                            ? "جاري التوثيق..."
                            : "التقاط/رفع صورة التسليم"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleDeliverWithPhoto(d.id, f);
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        onClick={() => handleDeliverWithPhoto(d.id)}
                        disabled={uploadingId === d.id}
                        className="rounded-xl bg-emerald-600 text-white font-bold text-xs px-4 py-2.5 hover:bg-emerald-500 cursor-pointer"
                      >
                        تأكيد التسليم فوراً
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
