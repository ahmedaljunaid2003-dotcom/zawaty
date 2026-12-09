"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Crown,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
  Plus,
  Upload,
  Trash2,
  LogOut,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Gift,
  AlertTriangle,
  Tag,
  Pencil,
  X,
  Bell,
  Building2,
} from "lucide-react";
import type {
  CategoryRecord,
  CouponRecord,
  OccasionRecord,
  ProductRecord,
  UserRecord,
} from "@/lib/db";

interface AdminOrderItem {
  id: string;
  product_name_ar: string;
  quantity: number;
  line_total_minor: number;
  custom_engraving?: string | null;
}

interface AdminOrder {
  id: string;
  order_number: string;
  tracking_token: string;
  status: string;
  total_minor: number;
  is_gift: number;
  hide_price_on_receipt: number;
  packaging_name_ar?: string | null;
  gift_message?: string | null;
  sender_name?: string | null;
  recipient_name: string;
  recipient_phone: string;
  shipping_city: string;
  shipping_address: string;
  customer_email?: string | null;
  created_at: string;
  items: AdminOrderItem[];
}

interface AdminStats {
  totalOrders: number;
  revenueMinor: number;
  totalProducts: number;
  lowStockCount: number;
  totalCustomers: number;
}

interface Props {
  initialUser: UserRecord | null;
  categories: CategoryRecord[];
  occasions: OccasionRecord[];
}

const PRESET_IMAGES = [
  { label: "عطر عود", url: "/images/oud-perfume.jpg" },
  { label: "صندوق سيادي", url: "/images/sovereign-box.jpg" },
  { label: "شوكولاتة مذهبة", url: "/images/artisan-chocolates.jpg" },
  { label: "ورود فاخرة", url: "/images/preserved-roses.jpg" },
  { label: "طقم تنفيذي", url: "/images/executive-set.jpg" },
  { label: "سلة التراث", url: "/images/heritage-hamper.jpg" },
  { label: "شمعة كريستال", url: "/images/crystal-candle.jpg" },
  { label: "صندوق مجوهرات", url: "/images/jewelry-keepsake.jpg" },
];

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: "قيد المراجعة", cls: "bg-zinc-800 text-zinc-200" },
  confirmed: { label: "مؤكد", cls: "bg-blue-950/70 text-blue-300 border border-blue-500/30" },
  preparing_gift: { label: "جاري تنسيق الهدية", cls: "bg-amber-950/70 text-[#F5DFAA] border border-[#C8A461]/40" },
  shipped: { label: "تم الشحن", cls: "bg-purple-950/70 text-purple-300 border border-purple-500/30" },
  delivered: { label: "تم التسليم", cls: "bg-emerald-950/70 text-emerald-300 border border-emerald-500/30" },
  cancelled: { label: "ملغي", cls: "bg-red-950/70 text-red-300 border border-red-500/30" },
};

function formatSar(minor: number): string {
  return `${(minor / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} ر.س`;
}

export default function AdminDashboard({ initialUser, categories, occasions }: Props) {
  const [user, setUser] = useState<UserRecord | null>(initialUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<
    "add" | "products" | "orders" | "coupons" | "notifications" | "b2b" | "users"
  >("add");
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [usersList, setUsersList] = useState<UserRecord[]>([]);
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    audience: string;
    recipient_target: string;
    message_ar: string;
    status: string;
    created_at: string;
  }>>([]);
  const [b2bList, setB2bList] = useState<Array<{
    id: string;
    company_name: string;
    contact_name: string;
    contact_phone: string;
    quantity: number;
    gift_tier: string;
    estimated_total_minor: number;
    created_at: string;
  }>>([]);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponTitle, setNewCouponTitle] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percent" | "fixed">("percent");
  const [newCouponValue, setNewCouponValue] = useState("15");
  const [newCouponMinSar, setNewCouponMinSar] = useState("0");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add Product Form State
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [subtitleAr, setSubtitleAr] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "cat-oud");
  const [occasionSlug, setOccasionSlug] = useState(
    occasions.find((o) => o.slug !== "all")?.slug ?? "vip"
  );
  const [productType, setProductType] = useState<"single" | "bundle" | "customizable">("customizable");
  const [priceSar, setPriceSar] = useState("");
  const [compareAtSar, setCompareAtSar] = useState("");
  const [stockQty, setStockQty] = useState("25");
  const [imageUrl, setImageUrl] = useState("/images/sovereign-box.jpg");
  const [badgeAr, setBadgeAr] = useState("إصدار جديد");
  const [allowEngraving, setAllowEngraving] = useState(true);
  const [isFeatured, setIsFeatured] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // Edit Product Modal State
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [editNameAr, setEditNameAr] = useState("");
  const [editSubtitleAr, setEditSubtitleAr] = useState("");
  const [editPriceSar, setEditPriceSar] = useState("");
  const [editCompareAtSar, setEditCompareAtSar] = useState("");
  const [editStockQty, setEditStockQty] = useState("");
  const [editBadgeAr, setEditBadgeAr] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAdminData = useCallback(async () => {
    const [prodRes, ordRes, cpnRes, notifRes, b2bRes, usrRes] = await Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/orders"),
      fetch("/api/admin/coupons"),
      fetch("/api/admin/notifications"),
      fetch("/api/corporate"),
      fetch("/api/admin/users"),
    ]);
    if (prodRes.ok) {
      const pData = await prodRes.json();
      setProducts(pData.products ?? []);
    }
    if (ordRes.ok) {
      const oData = await ordRes.json();
      setOrders(oData.orders ?? []);
      setStats(oData.stats ?? null);
    }
    if (cpnRes.ok) {
      const cData = await cpnRes.json();
      setCoupons(cData.coupons ?? []);
    }
    if (notifRes.ok) {
      const nData = await notifRes.json();
      setNotifications(nData.notifications ?? []);
    }
    if (b2bRes.ok) {
      const bData = await b2bRes.json();
      setB2bList(bData.inquiries ?? []);
    }
    if (usrRes.ok) {
      const uData = await usrRes.json();
      setUsersList(uData.users ?? []);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadAdminData();
    }
  }, [user, loadAdminData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "فشل تسجيل الدخول");
        return;
      }
      if (data.user.role !== "admin") {
        setAuthError("هذا الحساب ليس لديه صلاحيات المدير.");
        return;
      }
      setUser(data.user);
    } catch {
      setAuthError("تعذر الاتصال بالخادم");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "فشل رفع الصورة");
        return;
      }
      setImageUrl(data.url);
      showToast("تم رفع الصورة بنجاح!");
    } catch {
      showToast("حدث خطأ أثناء رفع الصورة");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingProduct(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr,
          nameEn,
          subtitleAr,
          descriptionAr,
          categoryId,
          occasionSlug,
          productType,
          priceSar: Number(priceSar),
          compareAtSar: compareAtSar ? Number(compareAtSar) : null,
          stockQty: Number(stockQty),
          imageUrl,
          badgeAr: badgeAr.trim() || null,
          allowEngraving,
          isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر إضافة المنتج");
        return;
      }
      showToast(`تمت إضافة "${data.product.name_ar}" إلى متجر ذواتي بنجاح!`);
      setNameAr("");
      setNameEn("");
      setSubtitleAr("");
      setDescriptionAr("");
      setPriceSar("");
      setCompareAtSar("");
      await loadAdminData();
      setTab("products");
    } catch {
      showToast("حدث خطأ أثناء الحفظ");
    } finally {
      setSubmittingProduct(false);
    }
  }

  async function handleStockDelta(product: ProductRecord, delta: number) {
    const nextStock = Math.max(0, product.stock_qty + delta);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockQty: nextStock }),
    });
    if (res.ok) {
      loadAdminData();
    }
  }

  function openEditModal(p: ProductRecord) {
    setEditingProduct(p);
    setEditNameAr(p.name_ar);
    setEditSubtitleAr(p.subtitle_ar);
    setEditPriceSar(String(p.price_minor / 100));
    setEditCompareAtSar(p.compare_at_minor ? String(p.compare_at_minor / 100) : "");
    setEditStockQty(String(p.stock_qty));
    setEditBadgeAr(p.badge_ar ?? "");
    setEditImageUrl(p.image_url);
  }

  async function handleSaveProductEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr: editNameAr,
          subtitleAr: editSubtitleAr,
          priceSar: Number(editPriceSar),
          compareAtSar: editCompareAtSar ? Number(editCompareAtSar) : null,
          stockQty: Number(editStockQty),
          badgeAr: editBadgeAr.trim() || null,
          imageUrl: editImageUrl,
        }),
      });
      if (res.ok) {
        showToast("تم تحديث بيانات المنتج بنجاح");
        setEditingProduct(null);
        loadAdminData();
      } else {
        showToast("تعذر حفظ التعديلات");
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleEditImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setEditImageUrl(data.url);
        showToast("تم رفع الصورة الجديدة!");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteProduct(productId: string) {
    const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
    if (res.ok) {
      showToast("تم تحديث/حذف المنتج بنجاح");
      loadAdminData();
    }
  }

  async function handleOrderStatusChange(orderId: string, status: string) {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast("تم تحديث حالة الطلب بنجاح");
      loadAdminData();
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCouponCode,
        titleAr: newCouponTitle,
        discountType: newCouponType,
        discountValue: Number(newCouponValue),
        minOrderSar: Number(newCouponMinSar || 0),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "تعذر إنشاء الكوبون");
      return;
    }
    showToast(`تم إنشاء كود الخصم ${data.coupon.code} بنجاح!`);
    setNewCouponCode("");
    setNewCouponTitle("");
    loadAdminData();
  }

  async function handleDeleteCoupon(id: string) {
    const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("تم حذف الكوبون");
      loadAdminData();
    }
  }

  async function handleToggleCoupon(cpn: CouponRecord) {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cpn.id, isActive: cpn.is_active !== 1 }),
    });
    if (res.ok) {
      showToast("تم تحديث حالة العرض");
      loadAdminData();
    }
  }

  async function handleUserApproval(
    userId: string,
    approvalStatus: "approved" | "pending" | "suspended"
  ) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, approvalStatus }),
    });
    if (res.ok) {
      showToast(
        approvalStatus === "approved"
          ? "تمت الموافقة وتفعيل الحساب بنجاح!"
          : "تم تحديث حالة الحساب"
      );
      loadAdminData();
    }
  }

  // Login Gate if not Admin
  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#FAF8F5] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#C8A461]/30 bg-[#111115] p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#C8A461]/15 border border-[#C8A461]/40 flex items-center justify-center mx-auto">
              <Crown className="w-7 h-7 text-[#C8A461]" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-[#F5DFAA]">
              إدارة ذواتي
            </h1>
            <p className="text-xs text-zinc-400">
              بوابة المدير لإضافة المنتجات والصور ومتابعة طلبات الهدايا
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">
                البريد الإلكتروني للمدير
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#C8A461]"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">كلمة المرور</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#C8A461]"
              />
            </div>

            {authError && (
              <div className="rounded-xl bg-red-950/50 border border-red-500/40 p-3 text-xs text-red-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3.5 text-sm hover:brightness-105 transition cursor-pointer"
            >
              {authLoading ? "جاري التحقق..." : "دخول لوحة الإدارة"}
            </button>
          </form>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs text-zinc-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C8A461] shrink-0" />
            <span>دخول مقتصر على الإدارة المعتمدة فقط — الجلسات مشفرة ومحمية.</span>
          </div>

          <Link
            href="/"
            className="flex items-center justify-center gap-2 text-xs text-zinc-400 hover:text-white pt-2"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            العودة إلى واجهة المتجر
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAF8F5]">
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 rounded-2xl border border-[#C8A461]/50 bg-[#141419] px-5 py-3.5 text-sm text-[#F5DFAA] shadow-2xl flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Admin Header */}
      <header className="border-b border-white/10 bg-[#0D0D11]/90 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C8A461]/15 border border-[#C8A461]/40 flex items-center justify-center">
              <Crown className="w-5 h-5 text-[#C8A461]" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-[#F5DFAA]">
                لوحة تحكم ذواتي
              </h1>
              <p className="text-[11px] text-zinc-400">مرحباً، {user.full_name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-zinc-200 hover:border-[#C8A461] transition"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>معاينة المتجر</span>
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-950/20 px-4 py-2 text-xs text-red-300 hover:bg-red-950/40 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* KPI Cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#111115] p-5">
              <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
                <span>إجمالي المبيعات</span>
                <TrendingUp className="w-4 h-4 text-[#C8A461]" />
              </div>
              <p className="text-2xl font-extrabold text-[#F5DFAA]">
                {formatSar(stats.revenueMinor)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111115] p-5">
              <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
                <span>عدد الطلبات</span>
                <ShoppingCart className="w-4 h-4 text-[#C8A461]" />
              </div>
              <p className="text-2xl font-extrabold text-white">{stats.totalOrders}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111115] p-5">
              <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
                <span>المنتجات والهدايا</span>
                <Package className="w-4 h-4 text-[#C8A461]" />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-extrabold text-white">{stats.totalProducts}</p>
                {stats.lowStockCount > 0 && (
                  <span className="text-[11px] text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {stats.lowStockCount} منخفض
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111115] p-5">
              <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
                <span>العملاء المسجلون</span>
                <Users className="w-4 h-4 text-[#C8A461]" />
              </div>
              <p className="text-2xl font-extrabold text-white">{stats.totalCustomers}</p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
          <button
            onClick={() => setTab("add")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "add"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>إضافة منتج أو هدية جديدة</span>
          </button>

          <button
            onClick={() => setTab("products")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "products"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>المنتجات والمخزون ({products.length})</span>
          </button>

          <button
            onClick={() => setTab("orders")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "orders"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>الطلبات والهدايا ({orders.length})</span>
          </button>

          <button
            onClick={() => setTab("coupons")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "coupons"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>العروض والكوبونات ({coupons.length})</span>
          </button>

          <button
            onClick={() => setTab("notifications")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "notifications"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>سجل الإشعارات ({notifications.length})</span>
          </button>

          <button
            onClick={() => setTab("b2b")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "b2b"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>طلبات الشركات ({b2bList.length})</span>
          </button>

          <button
            onClick={() => setTab("users")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === "users"
                ? "bg-[#C8A461] text-[#09090B]"
                : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>الحسابات والموافقات ({usersList.length})</span>
          </button>

          <Link
            href="/courier"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold bg-white/5 text-[#F5DFAA] border border-[#C8A461]/30 hover:bg-[#C8A461]/15 transition"
          >
            <span>بوابة المناديب ↗</span>
          </Link>
        </div>

        {/* Tab 1: Add Product & Upload Image */}
        {tab === "add" && (
          <form
            onSubmit={handleCreateProduct}
            className="grid lg:grid-cols-12 gap-8 rounded-3xl border border-white/10 bg-[#111115] p-6 sm:p-8"
          >
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-white mb-2">
                تفاصيل المنتج أو الهدية
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    الاسم بالعربية *
                  </label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: صندوق المسك الملكي الفاخر"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    الاسم بالإنجليزية *
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="Royal Musk Gift Box"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">
                  عنوان فرعي مختصر *
                </label>
                <input
                  type="text"
                  required
                  value={subtitleAr}
                  onChange={(e) => setSubtitleAr(e.target.value)}
                  placeholder="زجاجة مسك أبيض نقي مع مبخرة خشبية فاخرة"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">
                  الوصف التفصيلي *
                </label>
                <textarea
                  rows={3}
                  required
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                  placeholder="اكتب وصفاً يبرز فخامة الهدية ومكوناتها..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">القسم</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_ar}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">المناسبة</label>
                  <select
                    value={occasionSlug}
                    onChange={(e) => setOccasionSlug(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  >
                    {occasions
                      .filter((o) => o.slug !== "all")
                      .map((o) => (
                        <option key={o.id} value={o.slug}>
                          {o.name_ar}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">النوع</label>
                  <select
                    value={productType}
                    onChange={(e) =>
                      setProductType(e.target.value as "single" | "bundle" | "customizable")
                    }
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  >
                    <option value="customizable">قابل للتخصيص والنقش</option>
                    <option value="bundle">باقة / صندوق متكامل</option>
                    <option value="single">منتج مفرد</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">السعر (ر.س) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={priceSar}
                    onChange={(e) => setPriceSar(e.target.value)}
                    placeholder="490"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">قبل الخصم</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={compareAtSar}
                    onChange={(e) => setCompareAtSar(e.target.value)}
                    placeholder="590"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">المخزون *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">شارة مميزة</label>
                  <input
                    type="text"
                    value={badgeAr}
                    onChange={(e) => setBadgeAr(e.target.value)}
                    placeholder="جديد"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C8A461]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowEngraving}
                    onChange={(e) => setAllowEngraving(e.target.checked)}
                    className="accent-[#C8A461] w-4 h-4"
                  />
                  <span>تفعيل خيار نقش الاسم على الهدية</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#C8A461] w-4 h-4"
                  />
                  <span>عرض في المنتجات المميزة بالرئيسية</span>
                </label>
              </div>
            </div>

            {/* Image Upload & Preview */}
            <div className="lg:col-span-5 space-y-4">
              <h3 className="font-serif text-xl font-bold text-white">صورة المنتج</h3>

              <div className="rounded-2xl border border-[#C8A461]/30 bg-[#0B0B0E] h-64 overflow-hidden flex items-center justify-center">
                <img
                  src={imageUrl}
                  alt="معاينة الصورة"
                  className="w-full h-full object-cover"
                />
              </div>

              <label className="flex items-center justify-center gap-2 w-full rounded-xl border border-dashed border-[#C8A461]/50 bg-[#C8A461]/10 py-3 px-4 text-xs font-bold text-[#F5DFAA] hover:bg-[#C8A461]/20 transition cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? "جاري رفع الصورة..." : "رفع صورة من جهازك (PNG, JPG, WEBP, SVG)"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <div>
                <p className="text-[11px] text-zinc-400 mb-2">أو اختر من مكتبة ذواتي الجاهزة:</p>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_IMAGES.map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setImageUrl(p.url)}
                      className={`rounded-lg px-2 py-1.5 text-[11px] border transition cursor-pointer ${
                        imageUrl === p.url
                          ? "border-[#C8A461] bg-[#C8A461]/20 text-[#F5DFAA]"
                          : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingProduct}
                className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3.5 text-sm hover:brightness-105 transition cursor-pointer shadow-lg shadow-[#C8A461]/20"
              >
                {submittingProduct ? "جاري النشر..." : "نشر المنتج في متجر ذواتي"}
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Manage Products */}
        {tab === "products" && (
          <div className="rounded-3xl border border-white/10 bg-[#111115] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-white/5 text-xs text-zinc-400">
                  <tr>
                    <th className="p-4">المنتج</th>
                    <th className="p-4">القسم</th>
                    <th className="p-4">السعر</th>
                    <th className="p-4">المخزون</th>
                    <th className="p-4">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image_url}
                            alt={p.name_ar}
                            className="w-12 h-12 rounded-xl object-cover bg-black shrink-0"
                          />
                          <div>
                            <p className="font-bold text-white">{p.name_ar}</p>
                            <p className="text-xs text-zinc-500 font-mono">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-xs text-[#C8A461]">{p.category_name_ar}</td>
                      <td className="p-4 font-bold text-[#F5DFAA]">
                        {formatSar(p.price_minor)}
                      </td>
                      <td className="p-4">
                        <div className="inline-flex items-center gap-2 bg-white/5 rounded-lg px-2 py-1">
                          <button
                            onClick={() => handleStockDelta(p, -1)}
                            className="text-zinc-400 hover:text-white px-1.5 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-bold text-xs w-8 text-center">
                            {p.stock_qty}
                          </span>
                          <button
                            onClick={() => handleStockDelta(p, 5)}
                            className="text-zinc-400 hover:text-white px-1.5 cursor-pointer"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(p)}
                            title="تعديل المنتج والصورة والسعر"
                            className="p-2 rounded-lg bg-[#C8A461]/15 text-[#F5DFAA] hover:bg-[#C8A461]/30 transition cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id)}
                            title="حذف / أرشفة المنتج"
                            className="p-2 rounded-lg bg-red-950/30 text-red-300 hover:bg-red-950/60 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Manage Orders */}
        {tab === "orders" && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#111115] p-12 text-center text-zinc-400">
                لا توجد طلبات مسجلة حتى الآن. جرّب إرسال طلب من واجهة المتجر ليظهر هنا فوراً!
              </div>
            ) : (
              orders.map((order) => {
                const st = STATUS_LABELS[order.status] ?? STATUS_LABELS.confirmed;
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-white/10 bg-[#111115] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[#F5DFAA]">
                          {order.order_number}
                        </span>
                        <span className={`text-[11px] px-3 py-1 rounded-full ${st.cls}`}>
                          {st.label}
                        </span>
                        {order.is_gift === 1 && (
                          <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#C8A461]/15 text-[#F5DFAA]">
                            هدية {order.hide_price_on_receipt ? "• بدون سعر" : ""}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-emerald-400">
                          {formatSar(order.total_minor)}
                        </span>
                        <select
                          value={order.status}
                          onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                          className="bg-[#18181D] border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                        >
                          <option value="confirmed">مؤكد</option>
                          <option value="preparing_gift">جاري تنسيق الهدية</option>
                          <option value="shipped">تم الشحن</option>
                          <option value="delivered">تم التسليم</option>
                          <option value="cancelled">ملغي</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 text-xs text-zinc-300">
                      <div className="space-y-1">
                        <p>
                          <span className="text-zinc-500">المستلم:</span>{" "}
                          {order.recipient_name} ({order.recipient_phone})
                        </p>
                        <p>
                          <span className="text-zinc-500">العنوان:</span> {order.shipping_city} —{" "}
                          {order.shipping_address}
                        </p>
                        {order.packaging_name_ar && (
                          <p>
                            <span className="text-zinc-500">التغليف:</span>{" "}
                            {order.packaging_name_ar}
                          </p>
                        )}
                        {order.gift_message && (
                          <p className="text-[#F5DFAA] bg-white/5 rounded-lg p-2 mt-1">
                            &ldquo;{order.gift_message}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="text-zinc-500 mb-1">المنتجات المطلوبة:</p>
                        {order.items.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              {it.product_name_ar} × {it.quantity}
                              {it.custom_engraving ? ` (نقش: ${it.custom_engraving})` : ""}
                            </span>
                            <span className="text-[#F5DFAA]">
                              {formatSar(it.line_total_minor)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 4: Coupons & Offers */}
        {tab === "coupons" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateCoupon}
              className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#111115] p-6 space-y-4 h-fit"
            >
              <h3 className="font-serif text-xl font-bold text-white">إنشاء كود خصم جديد</h3>
              <input
                type="text"
                required
                placeholder="الكود (مثال: EID25)"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono uppercase"
              />
              <input
                type="text"
                required
                placeholder="وصف العرض (مثال: خصم 25% بمناسبة العيد)"
                value={newCouponTitle}
                onChange={(e) => setNewCouponTitle(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as "percent" | "fixed")}
                  className="bg-[#18181D] border border-white/10 rounded-xl px-2 py-2 text-xs text-white"
                >
                  <option value="percent">نسبة %</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
                <input
                  type="number"
                  required
                  min="1"
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(e.target.value)}
                  placeholder="القيمة"
                  className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  min="0"
                  value={newCouponMinSar}
                  onChange={(e) => setNewCouponMinSar(e.target.value)}
                  placeholder="أدنى طلب"
                  className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3 text-xs cursor-pointer"
              >
                حفظ وتفعيل العرض
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {coupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className="rounded-2xl border border-white/10 bg-[#111115] p-4 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-[#F5DFAA] bg-[#C8A461]/15 px-2.5 py-0.5 rounded-lg">
                        {cpn.code}
                      </span>
                      <span className="text-xs text-zinc-400">
                        استُخدم {cpn.usage_count} مرة
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">{cpn.title_ar}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleCoupon(cpn)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        cpn.is_active === 1
                          ? "bg-emerald-950/50 text-emerald-300 border border-emerald-500/30"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {cpn.is_active === 1 ? "نشط" : "معطّل"}
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(cpn.id)}
                      className="p-2 rounded-lg bg-red-950/30 text-red-300 hover:bg-red-950/60 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Notifications Log */}
        {tab === "notifications" && (
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#111115] p-10 text-center text-xs text-zinc-400">
                لا توجد إشعارات مرسلة بعد.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-white/10 bg-[#111115] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#C8A461]/15 text-[#F5DFAA] font-bold">
                        {n.audience === "sender"
                          ? "المُرسِل"
                          : n.audience === "recipient"
                          ? "المستلم"
                          : "الإدارة"}
                      </span>
                      <span className="text-zinc-400 font-mono">{n.recipient_target}</span>
                    </div>
                    <p className="text-zinc-200">{n.message_ar}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <a
                      href={`https://wa.me/967777056495?text=${encodeURIComponent(n.message_ar)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-3 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-600/30"
                    >
                      واتساب لـ 777056495 ↗
                    </a>
                    <span className="text-emerald-400 font-bold">✓ {n.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 6: Corporate B2B Inquiries */}
        {tab === "b2b" && (
          <div className="space-y-3">
            {b2bList.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#111115] p-10 text-center text-xs text-zinc-400">
                لا توجد طلبات شركات مسجلة حتى الآن.
              </div>
            ) : (
              b2bList.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-white/10 bg-[#111115] p-5 flex flex-wrap items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-white text-sm">{b.company_name}</p>
                    <p className="text-zinc-400">
                      المسؤول: {b.contact_name} ({b.contact_phone})
                    </p>
                    <p className="text-[#C8A461]">
                      الكمية: {b.quantity} هدية • الفئة: {b.gift_tier}
                    </p>
                  </div>
                  <span className="font-extrabold text-emerald-400 text-sm">
                    {formatSar(b.estimated_total_minor)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 7: Users & Approvals */}
        {tab === "users" && (
          <div className="space-y-3">
            {usersList.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl border border-white/10 bg-[#111115] p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{u.full_name}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[#F5DFAA]">
                      {u.role === "admin"
                        ? "مدير"
                        : u.role === "courier"
                        ? "مندوب توصيل"
                        : "عميل"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        u.approval_status === "pending"
                          ? "bg-amber-950/70 text-[#F5DFAA] border border-[#C8A461]/40"
                          : u.approval_status === "suspended"
                          ? "bg-red-950/70 text-red-300"
                          : "bg-emerald-950/70 text-emerald-300"
                      }`}
                    >
                      {u.approval_status === "pending"
                        ? "بانتظار الموافقة"
                        : u.approval_status === "suspended"
                        ? "موقوف"
                        : "مفعل ✓"}
                    </span>
                  </div>
                  <p className="text-zinc-400 font-mono">{u.email}</p>
                </div>

                {u.role !== "admin" || u.email !== "afnan@zawaty.sa" ? (
                  <div className="flex items-center gap-2">
                    {u.approval_status !== "approved" && (
                      <button
                        onClick={() => handleUserApproval(u.id, "approved")}
                        className="rounded-xl bg-emerald-600 text-white font-bold px-3.5 py-2 hover:bg-emerald-500 cursor-pointer"
                      >
                        موافقة وتفعيل
                      </button>
                    )}
                    {u.approval_status !== "suspended" && (
                      <button
                        onClick={() => handleUserApproval(u.id, "suspended")}
                        className="rounded-xl border border-red-500/30 bg-red-950/30 text-red-300 px-3.5 py-2 hover:bg-red-950/50 cursor-pointer"
                      >
                        إيقاف
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] text-[#C8A461] font-bold">
                    المدير العام الأساسي
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Full Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProductEdit}
            className="bg-[#111115] border border-[#C8A461]/40 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-serif text-xl font-bold text-[#F5DFAA]">
                تعديل المنتج: {editingProduct.name_ar}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={editImageUrl}
                alt={editNameAr}
                className="w-20 h-20 rounded-2xl object-cover bg-black border border-white/10 shrink-0"
              />
              <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#C8A461]/50 bg-[#C8A461]/10 py-3 px-4 text-xs font-bold text-[#F5DFAA] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? "جاري الرفع..." : "تغيير صورة المنتج"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleEditImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={editNameAr}
                onChange={(e) => setEditNameAr(e.target.value)}
                placeholder="الاسم بالعربية"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
              <input
                type="text"
                required
                value={editSubtitleAr}
                onChange={(e) => setEditSubtitleAr(e.target.value)}
                placeholder="الوصف المختصر"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">السعر (ر.س)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={editPriceSar}
                    onChange={(e) => setEditPriceSar(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">قبل الخصم</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={editCompareAtSar}
                    onChange={(e) => setEditCompareAtSar(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">المخزون</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editStockQty}
                    onChange={(e) => setEditStockQty(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">الشارة</label>
                  <input
                    type="text"
                    value={editBadgeAr}
                    onChange={(e) => setEditBadgeAr(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-xs text-zinc-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold px-6 py-2.5 text-xs cursor-pointer"
              >
                {savingEdit ? "جاري الحفظ..." : "حفظ التعديلات"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
