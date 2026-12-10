"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Gift,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Search,
  Star,
  Plus,
  Minus,
  X,
  CheckCircle2,
  PackageCheck,
  EyeOff,
  PenTool,
  ArrowLeft,
  Crown,
  Truck,
  User,
  LogOut,
  Settings,
  Tag,
  Calendar,
  Award,
  CreditCard,
  Clock,
  ExternalLink,
  Trash2,
  Heart,
  FileText,
  MapPin,
  RotateCcw,
} from "lucide-react";
import TaxInvoiceModal from "./TaxInvoiceModal";
import type {
  CategoryRecord,
  CouponRecord,
  CustomerAddressRecord,
  OccasionRecord,
  PackagingOptionRecord,
  ProductRecord,
  UserRecord,
} from "@/lib/db";
import {
  ConciergeChatWidget,
  GiftConciergeAndBoxSection,
  InteractiveLocationPin,
  SubscriptionsAndReviewsSection,
  type ReviewItem,
} from "./ZawatyInteractiveExtras";

interface CartItem {
  product: ProductRecord;
  quantity: number;
  customEngraving?: string;
}

interface OrderConfirmation {
  order_number: string;
  tracking_token: string;
  subtotal_minor: number;
  gift_fee_minor: number;
  shipping_minor: number;
  tax_minor: number;
  total_minor: number;
  status: string;
}

interface Props {
  initialCategories: CategoryRecord[];
  initialOccasions: OccasionRecord[];
  initialPackaging: PackagingOptionRecord[];
  initialProducts: ProductRecord[];
  initialCoupons: CouponRecord[];
  initialReviews: ReviewItem[];
  initialUser: UserRecord | null;
}

type CurrencyCode = "SAR" | "AED" | "USD";
const CURRENCY_RATES: Record<CurrencyCode, { rate: number; label: string }> = {
  SAR: { rate: 1, label: "ر.س" },
  AED: { rate: 0.98, label: "د.إ" },
  USD: { rate: 0.2667, label: "$" },
};

function formatPriceWithCurrency(minorSar: number, currency: CurrencyCode): string {
  const { rate, label } = CURRENCY_RATES[currency];
  const val = (minorSar / 100) * rate;
  const formatted = val.toLocaleString("en-US", {
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return currency === "USD" ? `$${formatted}` : `${formatted} ${label}`;
}

interface UserOrderRecord {
  id: string;
  order_number: string;
  tracking_token: string;
  status: string;
  total_minor: number;
  recipient_name: string;
  shipping_city: string;
  created_at: string;
  packaging_name_ar?: string | null;
  items: Array<{
    id: string;
    product_name_ar: string;
    quantity: number;
    line_total_minor: number;
    custom_engraving?: string | null;
  }>;
}

function formatSar(minor: number): string {
  const major = minor / 100;
  return `${major.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ر.س`;
}

export default function ZawatyStorefront({
  initialCategories,
  initialOccasions,
  initialPackaging,
  initialProducts,
  initialCoupons,
  initialReviews,
  initialUser,
}: Props) {
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [currency, setCurrency] = useState<CurrencyCode>("SAR");
  const formatSar = (minor: number) => formatPriceWithCurrency(minor, currency);

  const [user, setUser] = useState<UserRecord | null>(initialUser);
  const [occasionsList, setOccasionsList] = useState<
    Array<{ id: string; person_name: string; occasion_title: string; event_date: string }>
  >([]);
  const [newOccPerson, setNewOccPerson] = useState("");
  const [newOccTitle, setNewOccTitle] = useState("");
  const [newOccDate, setNewOccDate] = useState("");
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | "track">("login");
  const [authFullName, setAuthFullName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authRole, setAuthRole] = useState<"customer" | "courier" | "admin">("customer");
  const [authPendingMsg, setAuthPendingMsg] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [myOrders, setMyOrders] = useState<UserOrderRecord[]>([]);
  const [trackQuery, setTrackQuery] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackedResult, setTrackedResult] = useState<{
    order_number: string;
    tracking_token: string;
    status: string;
    total_minor: number;
    recipient_name: string;
    shipping_city: string;
    events: Array<{ note_ar: string; created_at: string }>;
  } | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [products, setProducts] = useState<ProductRecord[]>(initialProducts);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedOccasion, setSelectedOccasion] = useState<string>("all");
  const [budgetFilter, setBudgetFilter] = useState<"all" | "under500" | "500to1000" | "over1000">("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "rating">("featured");
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddressRecord[]>([]);
  const [profileFullName, setProfileFullName] = useState(initialUser?.full_name ?? "");
  const [profilePhone, setProfilePhone] = useState(initialUser?.phone ?? "");
  const [profileCity, setProfileCity] = useState(initialUser?.default_city ?? "الرياض");
  const [profileAddress, setProfileAddress] = useState(initialUser?.default_address ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [newAddrLabel, setNewAddrLabel] = useState("");
  const [newAddrName, setNewAddrName] = useState("");
  const [newAddrPhone, setNewAddrPhone] = useState("");
  const [newAddrCity, setNewAddrCity] = useState("الرياض");
  const [newAddrLine, setNewAddrLine] = useState("");
  const [saveAddressOnCheckout, setSaveAddressOnCheckout] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [invoiceOrder, setInvoiceOrder] = useState<{
    order_number: string;
    tracking_token: string;
    total_minor: number;
    tax_minor?: number;
    recipient_name: string;
    shipping_city: string;
    items?: UserOrderRecord["items"];
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<ProductRecord | null>(null);
  const [engravingInput, setEngravingInput] = useState("");

  // Gift Studio State
  const [isGift, setIsGift] = useState(true);
  const [hidePrice, setHidePrice] = useState(true);
  const [selectedPackagingId, setSelectedPackagingId] = useState<string>(
    initialPackaging[0]?.id ?? "pkg-obsidian"
  );
  const [giftMessage, setGiftMessage] = useState(
    "كل عام وأنت بخير، هدية تليق بذوقك الرفيع من ذواتي."
  );
  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingCity, setShippingCity] = useState("الرياض");
  const [shippingAddress, setShippingAddress] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("2026-12-08");
  const [deliverySlot, setDeliverySlot] = useState("توصيل سريع خلال 3 ساعات");
  const [deliveryLat, setDeliveryLat] = useState<number>(24.7136);
  const [deliveryLng, setDeliveryLng] = useState<number>(46.6753);
  const [askRecipientAddress, setAskRecipientAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"mada" | "apple_pay" | "card" | "tabby">("mada");

  // Coupon State
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountMinor: number } | null>(
    null
  );
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<OrderConfirmation | null>(null);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      const matchCat = selectedCategory === "all" || p.category_id === selectedCategory;
      const matchOcc = selectedOccasion === "all" || p.occasion_slug === selectedOccasion;
      const matchBudget =
        budgetFilter === "all"
          ? true
          : budgetFilter === "under500"
          ? p.price_minor < 50000
          : budgetFilter === "500to1000"
          ? p.price_minor >= 50000 && p.price_minor <= 100000
          : p.price_minor > 100000;
      const matchWish = !wishlistOnly || wishlistIds.includes(p.id);
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.subtitle_ar.toLowerCase().includes(q) ||
        p.category_name_ar.toLowerCase().includes(q);
      return matchCat && matchOcc && matchBudget && matchWish && matchQuery;
    });
    if (sortBy === "price_asc") return [...list].sort((a, b) => a.price_minor - b.price_minor);
    if (sortBy === "price_desc") return [...list].sort((a, b) => b.price_minor - a.price_minor);
    if (sortBy === "rating") return [...list].sort((a, b) => b.rating_avg - a.rating_avg);
    return list;
  }, [products, selectedCategory, selectedOccasion, budgetFilter, sortBy, wishlistOnly, wishlistIds, searchQuery]);

  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      return;
    }
    setProfileFullName(user.full_name);
    setProfilePhone(user.phone ?? "");
    setProfileCity(user.default_city ?? "الرياض");
    setProfileAddress(user.default_address ?? "");
    if (user.preferred_currency) setCurrency(user.preferred_currency);

    Promise.all([
      fetch("/api/account/addresses").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/account/wishlist").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([addrData, wishData]) => {
        if (addrData?.addresses) {
          setSavedAddresses(addrData.addresses);
          const def = addrData.addresses.find((a: CustomerAddressRecord) => a.is_default === 1);
          if (def && !recipientName) {
            setRecipientName(def.recipient_name);
            setRecipientPhone(def.recipient_phone);
            setShippingCity(def.city);
            setShippingAddress(def.address_line);
            if (def.delivery_lat) setDeliveryLat(def.delivery_lat);
            if (def.delivery_lng) setDeliveryLng(def.delivery_lng);
          }
        }
        if (wishData?.wishlist) {
          setWishlistIds(wishData.wishlist);
        }
      })
      .catch(() => undefined);
  }, [user]);

  async function toggleWishlist(productId: string) {
    if (user) {
      const res = await fetch("/api/account/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds(data.wishlist ?? []);
        return;
      }
    }
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profileFullName,
          phone: profilePhone || null,
          defaultCity: profileCity || null,
          defaultAddress: profileAddress || null,
          preferredCurrency: currency,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        setProfileMsg("تم حفظ بياناتك في ملفك الشخصي بنجاح ✓");
      } else {
        setProfileMsg(data.error || "تعذر حفظ البيانات");
      }
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: newAddrLabel,
        recipientName: newAddrName,
        recipientPhone: newAddrPhone,
        city: newAddrCity,
        addressLine: newAddrLine,
        isDefault: savedAddresses.length === 0,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSavedAddresses(data.addresses ?? []);
      setNewAddrLabel("");
      setNewAddrName("");
      setNewAddrPhone("");
      setNewAddrLine("");
    }
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setSavedAddresses(data.addresses ?? []);
    }
  }

  function applySavedAddress(addr: CustomerAddressRecord) {
    setRecipientName(addr.recipient_name);
    setRecipientPhone(addr.recipient_phone);
    setShippingCity(addr.city);
    setShippingAddress(addr.address_line);
    if (addr.delivery_lat) setDeliveryLat(addr.delivery_lat);
    if (addr.delivery_lng) setDeliveryLng(addr.delivery_lng);
  }

  function handleReorder(ord: UserOrderRecord) {
    const nextCart: CartItem[] = [];
    for (const item of ord.items) {
      const found = products.find((p) => p.name_ar === item.product_name_ar);
      if (found) {
        nextCart.push({ product: found, quantity: item.quantity });
      }
    }
    if (nextCart.length > 0) {
      setCart(nextCart);
      setRecipientName(ord.recipient_name);
      setShippingCity(ord.shipping_city);
      setIsAccountOpen(false);
      setIsCartOpen(true);
    }
  }

  const totalItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const selectedPackaging = useMemo(
    () => initialPackaging.find((p) => p.id === selectedPackagingId) ?? initialPackaging[0],
    [initialPackaging, selectedPackagingId]
  );

  const subtotalMinor = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price_minor * item.quantity, 0),
    [cart]
  );
  const giftFeeMinor = isGift && cart.length > 0 ? (selectedPackaging?.fee_minor ?? 0) : 0;
  const discountMinor = appliedCoupon ? Math.min(subtotalMinor, appliedCoupon.discountMinor) : 0;
  const discountedSubtotal = Math.max(0, subtotalMinor - discountMinor);
  const shippingMinor = cart.length === 0 ? 0 : discountedSubtotal >= 50000 ? 0 : 3500;
  const taxMinor = Math.round((discountedSubtotal + giftFeeMinor) * 0.15);
  const grandTotalMinor = discountedSubtotal + giftFeeMinor + shippingMinor + taxMinor;

  async function handleApplyCoupon(codeOverride?: string) {
    const codeToUse = (codeOverride ?? couponInput).trim();
    if (!codeToUse) return;
    setCouponMessage(null);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: codeToUse, subtotalMinor }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponMessage(data.error || "كود غير صالح");
      return;
    }
    setCouponInput(data.coupon.code);
    setAppliedCoupon({ code: data.coupon.code, discountMinor: data.discountMinor });
    setCouponMessage(`تم تطبيق خصم ${formatSar(data.discountMinor)} بنجاح!`);
  }

  function addToCart(product: ProductRecord, customEngraving?: string) {
    setOrderSuccess(null);
    setOrderError(null);
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && (i.customEngraving ?? "") === (customEngraving ?? "")
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(updated[idx].quantity + 1, product.stock_qty),
        };
        return updated;
      }
      return [...prev, { product, quantity: 1, customEngraving }];
    });
    setIsCartOpen(true);
  }

  function updateQty(index: number, delta: number) {
    setCart((prev) =>
      prev
        .map((item, i) => {
          if (i !== index) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(nextQty, item.product.stock_qty) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    setIsSubmitting(true);
    setOrderError(null);

    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `zwt-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
            customEngraving: c.customEngraving,
          })),
          isGift,
          hidePriceOnReceipt: hidePrice,
          packagingOptionId: selectedPackagingId,
          giftMessage,
          senderName,
          recipientName,
          recipientPhone,
          shippingCity,
          shippingAddress: askRecipientAddress && !shippingAddress.trim() ? "سيتم تأكيده من المستلم" : shippingAddress,
          couponCode: appliedCoupon?.code,
          deliveryDate,
          deliverySlot,
          deliveryLat,
          deliveryLng,
          askRecipientAddress,
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || "حدث خطأ أثناء تأكيد الطلب");
        return;
      }

      setOrderSuccess(data.order);
      setCart([]);

      if (user && saveAddressOnCheckout && !askRecipientAddress && shippingAddress.trim().length >= 3) {
        fetch("/api/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: shippingCity || "عنوان التوصيل",
            recipientName,
            recipientPhone,
            city: shippingCity,
            addressLine: shippingAddress,
            deliveryLat,
            deliveryLng,
            isDefault: savedAddresses.length === 0,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((addrRes) => {
            if (addrRes?.addresses) setSavedAddresses(addrRes.addresses);
          })
          .catch(() => undefined);
      }

      // Refresh catalog stock from server
      const catRes = await fetch("/api/catalog");
      if (catRes.ok) {
        const catData = await catRes.json();
        if (Array.isArray(catData.products)) {
          setProducts(catData.products);
        }
      }
    } catch {
      setOrderError("تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function openAccountModal() {
    setIsAccountOpen(true);
    setAuthError(null);
    if (user) {
      const [ordRes, occRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/account/occasions"),
      ]);
      if (ordRes.ok) {
        const data = await ordRes.json();
        setMyOrders(data.orders ?? []);
      }
      if (occRes.ok) {
        const occData = await occRes.json();
        setOccasionsList(occData.occasions ?? []);
      }
    }
  }

  async function handleAddOccasion(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/occasions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        personName: newOccPerson,
        occasionTitle: newOccTitle,
        eventDate: newOccDate,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setOccasionsList((prev) => [...prev, data.occasion]);
      setNewOccPerson("");
      setNewOccTitle("");
      setNewOccDate("");
    }
  }

  async function handleDeleteOccasion(id: string) {
    const res = await fetch(`/api/account/occasions?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setOccasionsList((prev) => prev.filter((o) => o.id !== id));
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setAuthPendingMsg(null);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login"
          ? { email: authEmail, password: authPassword }
          : {
              fullName: authFullName,
              email: authEmail,
              phone: authPhone,
              password: authPassword,
              requestedRole: authRole,
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "تعذر إتمام العملية");
        return;
      }
      if (data.pendingApproval) {
        setAuthPendingMsg(data.message);
        setAuthFullName("");
        setAuthEmail("");
        setAuthPhone("");
        setAuthPassword("");
        return;
      }
      setUser(data.user);
      const ordRes = await fetch("/api/orders");
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        setMyOrders(ordData.orders ?? []);
      }
    } catch {
      setAuthError("تعذر الاتصال بالخادم");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMyOrders([]);
  }

  async function handleTrackOrder(e: React.FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setTrackedResult(null);
    if (!trackQuery.trim()) return;
    const res = await fetch(
      `/api/orders?track=${encodeURIComponent(trackQuery.trim())}&phone=${encodeURIComponent(trackPhone.trim())}`
    );
    const data = await res.json();
    if (!res.ok) {
      setTrackError(data.error || "لم يتم العثور على الطلب");
      return;
    }
    setTrackedResult(data.trackedOrder);
  }

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen flex flex-col bg-[#09090B] text-[#FAF8F5] overflow-x-hidden">
      {/* Top Luxury Bar */}
      <div className="border-b border-white/10 bg-[#0D0D11]/90 backdrop-blur-md text-xs text-[#C8A461] py-2 px-4 flex flex-wrap items-center justify-between gap-3 max-w-full">
        <div className="flex items-center gap-2 mx-auto">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            عروض ذواتي: استخدم كود <strong className="text-[#F5DFAA]">ZAWATY20</strong> لخصم 20% • توصيل سريع مجاني فوق 500 ر.س
          </span>
        </div>
        <div className="flex items-center gap-1.5 mx-auto sm:mx-0">
          <button
            onClick={() => setLang((prev) => (prev === "ar" ? "en" : "ar"))}
            className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-white/10 text-[#F5DFAA] hover:bg-white/20 transition cursor-pointer ml-2"
          >
            {lang === "ar" ? "EN" : "عربي"}
          </button>
          {(["SAR", "AED", "USD"] as CurrencyCode[]).map((c) => (
            <button
              key={c}
              onClick={() => setCurrency(c)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition cursor-pointer ${
                currency === c
                  ? "bg-[#C8A461] text-[#09090B]"
                  : "bg-white/5 text-zinc-400 hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Main Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F5DFAA] via-[#C8A461] to-[#7F5D28] p-[1px]">
              <div className="w-full h-full rounded-[11px] bg-[#09090B] flex items-center justify-center">
                <Crown className="w-5 h-5 text-[#C8A461]" />
              </div>
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold tracking-wide text-[#F5DFAA]">
                ذواتي
              </h1>
              <p className="text-[11px] tracking-[0.2em] text-zinc-400 uppercase">
                ZAWATY LUXURY GIFTING
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن عطر، صندوق هدايا، شوكولاتة، أو مناسبة..."
                className="w-full bg-white/5 border border-white/10 rounded-full py-2.5 pr-10 pl-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461] transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="#catalog"
              className="hidden lg:inline-flex text-sm text-zinc-300 hover:text-[#F5DFAA] transition px-2.5 py-2"
            >
              {lang === "ar" ? "الكتالوج" : "Catalog"}
            </a>
            <Link
              href="/corporate"
              className="hidden sm:inline-flex text-xs font-semibold text-zinc-300 hover:text-[#F5DFAA] transition px-2.5 py-2"
            >
              {lang === "ar" ? "هدايا الشركات" : "Corporate B2B"}
            </Link>
            <button
              onClick={openAccountModal}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 text-zinc-200 text-xs font-semibold px-3.5 py-2 hover:border-[#C8A461] transition cursor-pointer"
            >
              <User className="w-4 h-4 text-[#C8A461]" />
              <span className="hidden sm:inline">
                {user ? user.full_name.split(" ")[0] : "حسابي وطلباتي"}
              </span>
            </button>
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#C8A461] to-[#9E7B3B] text-[#09090B] font-bold text-xs sm:text-sm px-3.5 sm:px-5 py-2 sm:py-2.5 hover:brightness-110 transition shadow-lg shadow-[#C8A461]/15 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden xs:inline sm:inline">سلة الهدايا</span>
              {totalItems > 0 && (
                <span className="bg-[#09090B] text-[#F5DFAA] text-xs font-extrabold px-2 py-0.5 rounded-full">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن عطر، صندوق هدايا، أو مناسبة..."
              className="w-full bg-white/5 border border-white/10 rounded-full py-2 pr-10 pl-4 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461] transition"
            />
          </div>
        </div>
      </header>

      {/* Hero Editorial Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(200,164,97,0.14),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#C8A461]/30 bg-[#C8A461]/10 text-[#F5DFAA] text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مجموعة ذواتي الحصرية ٢٠٢٦ • تصميم وتنسيق الهدايا العالمية</span>
            </div>

            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white">
              فن الإهداء...
              <span className="block text-transparent bg-clip-text bg-gradient-to-l from-[#F5DFAA] via-[#C8A461] to-[#9A7234]">
                بأناقة تخلد في الذاكرة
              </span>
            </h2>

            <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-xl">
              اكتشف تشكيلة ذواتي المختارة من العود الملكي، الشوكولاتة البلجيكية المذهبة،
              الورود الخالدة، وصناديق الهدايا المصممة بعناية فائقة مع تخصيص كامل للتغليف
              وبطاقة الإهداء وإخفاء السعر عن المستلم.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-bold px-7 py-3.5 text-sm hover:brightness-105 transition shadow-xl shadow-[#C8A461]/20"
              >
                <span>تصفح الهدايا الفاخرة</span>
                <ArrowLeft className="w-4 h-4" />
              </a>
              <button
                onClick={() => setIsCartOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 text-white font-medium px-6 py-3.5 text-sm hover:border-[#C8A461]/60 transition cursor-pointer"
              >
                <Gift className="w-4 h-4 text-[#C8A461]" />
                <span>صمّم هديتك الآن</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10">
              <div>
                <p className="text-xl font-bold text-[#F5DFAA]">+500</p>
                <p className="text-xs text-zinc-400 mt-0.5">تنسيق وتغليف مخصص</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#F5DFAA]">100%</p>
                <p className="text-xs text-zinc-400 mt-0.5">حماية وأمان للطلبات</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#F5DFAA]">4.98 ★</p>
                <p className="text-xs text-zinc-400 mt-0.5">تقييم عملاء ذواتي</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden border border-[#C8A461]/25 bg-[#111115] shadow-2xl shadow-black/60">
              <img
                src="/images/hero-gift-box.jpg"
                alt="صندوق هدايا ذواتي الفاخر"
                className="w-full h-[340px] sm:h-[420px] object-cover"
              />
              <div className="absolute bottom-4 right-4 left-4 rounded-2xl bg-[#09090B]/80 backdrop-blur-md border border-white/10 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#C8A461] font-semibold">تغليف الأوبسيديان والذهب</p>
                  <p className="text-sm text-white font-medium mt-0.5">
                    يُقدّم مع ختم شمعي وبطاقة قطنية فاخرة
                  </p>
                </div>
                <span className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-[#C8A461]/20 text-[#F5DFAA] border border-[#C8A461]/30">
                  جاهز للإهداء
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Flash Offers & Coupons Strip */}
      {initialCoupons.length > 0 && (
        <section className="border-b border-[#C8A461]/20 bg-gradient-to-r from-[#14110B] via-[#19140C] to-[#14110B] py-4 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#F5DFAA]">
              <Tag className="w-4 h-4 text-[#C8A461]" />
              <span>العروض والكوبونات النشطة الآن:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {initialCoupons.map((cpn) => (
                <button
                  key={cpn.id}
                  onClick={() => {
                    setCouponInput(cpn.code);
                    setIsCartOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#C8A461]/40 bg-[#C8A461]/10 px-3.5 py-1 text-xs text-[#F5DFAA] hover:bg-[#C8A461]/20 transition cursor-pointer"
                >
                  <span className="font-mono font-extrabold">{cpn.code}</span>
                  <span className="text-zinc-300 text-[11px]">{cpn.title_ar}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Catalog & Filters */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C8A461] font-semibold mb-2">
              المجموعة المختارة
            </p>
            <h3 className="font-serif text-3xl sm:text-4xl font-bold text-white">
              منتجات وهدايا ذواتي
            </h3>
          </div>

          {/* Mobile Search */}
          <div className="md:hidden relative w-full">
            <Search className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن هدية أو منتج..."
              className="w-full bg-white/5 border border-white/10 rounded-full py-2.5 pr-10 pl-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461]"
            />
          </div>
        </div>

        {/* Occasion Pills */}
        <div className="flex flex-wrap items-center gap-2.5 mb-5">
          <span className="text-xs text-zinc-400 ml-2">المناسبة:</span>
          {initialOccasions.map((occ) => (
            <button
              key={occ.id}
              onClick={() => setSelectedOccasion(occ.slug)}
              className={`px-4 py-2 rounded-full text-xs font-medium transition cursor-pointer ${
                selectedOccasion === occ.slug
                  ? "bg-[#C8A461] text-[#09090B] font-bold"
                  : "bg-white/5 text-zinc-300 border border-white/10 hover:border-[#C8A461]/50"
              }`}
            >
              {occ.name_ar}
            </button>
          ))}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2.5 mb-10">
          <span className="text-xs text-zinc-400 ml-2">القسم:</span>
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-1.5 rounded-lg text-xs transition cursor-pointer ${
              selectedCategory === "all"
                ? "bg-white/15 text-[#F5DFAA] border border-[#C8A461]/50"
                : "bg-transparent text-zinc-400 border border-white/10 hover:text-white"
            }`}
          >
            كل الأقسام
          </button>
          {initialCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-white/15 text-[#F5DFAA] border border-[#C8A461]/50"
                  : "bg-transparent text-zinc-400 border border-white/10 hover:text-white"
              }`}
            >
              {cat.name_ar}
            </button>
          ))}
        </div>

        {/* Budget & Wishlist Quick Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <span className="text-xs text-zinc-400 ml-2">الميزانية:</span>
          {[
            { id: "all", label: "الكل" },
            { id: "under500", label: "أقل من 500 ر.س" },
            { id: "500to1000", label: "500 - 1,000 ر.س" },
            { id: "over1000", label: "فخامة +1,000 ر.س" },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() =>
                setBudgetFilter(b.id as "all" | "under500" | "500to1000" | "over1000")
              }
              className={`px-3.5 py-1.5 rounded-full text-[11px] transition cursor-pointer ${
                budgetFilter === b.id
                  ? "bg-[#C8A461]/25 text-[#F5DFAA] border border-[#C8A461]/50 font-bold"
                  : "bg-white/5 text-zinc-400 border border-white/10 hover:text-white"
              }`}
            >
              {b.label}
            </button>
          ))}
          <button
            onClick={() => setWishlistOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] transition cursor-pointer ${
              wishlistOnly
                ? "bg-rose-950/60 text-rose-300 border border-rose-500/40 font-bold"
                : "bg-white/5 text-zinc-400 border border-white/10 hover:text-white"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlistOnly ? "fill-rose-400" : ""}`} />
            <span>المفضلة ({wishlistIds.length})</span>
          </button>

          <div className="mr-auto flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">ترتيب:</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price_asc" | "price_desc" | "rating")
              }
              className="bg-[#18181D] border border-white/10 rounded-full px-3 py-1.5 text-[11px] text-[#F5DFAA] focus:outline-none focus:border-[#C8A461]"
            >
              <option value="featured">المميزة أولاً</option>
              <option value="price_asc">السعر: من الأقل</option>
              <option value="price_desc">السعر: من الأعلى</option>
              <option value="rating">الأعلى تقييماً</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#111115] p-14 text-center">
            <Gift className="w-10 h-10 text-[#C8A461] mx-auto mb-3 opacity-80" />
            <p className="text-lg font-medium text-white">لم يتم العثور على منتجات مطابقة</p>
            <p className="text-sm text-zinc-400 mt-1">
              جرّب تغيير الفلتر أو البحث بكلمة أخرى.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const attrs = JSON.parse(product.attributes_json || "{}") as Record<
                string,
                string | boolean
              >;
              return (
                <article
                  key={product.id}
                  className="group rounded-3xl border border-white/10 bg-[#111115] overflow-hidden flex flex-col hover:border-[#C8A461]/45 transition duration-300 shadow-lg shadow-black/40"
                >
                  <div
                    onClick={() => {
                      setActiveProduct(product);
                      setActiveImageIdx(0);
                      setEngravingInput("");
                    }}
                    className="relative h-64 bg-[#0D0D10] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={product.image_url}
                      alt={product.name_ar}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    {product.badge_ar && (
                      <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-[11px] font-bold bg-[#09090B]/85 text-[#F5DFAA] border border-[#C8A461]/40 backdrop-blur-md">
                        {product.badge_ar}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product.id);
                      }}
                      aria-label="إضافة للمفضلة"
                      className="absolute top-4 left-4 p-2 rounded-full bg-black/65 border border-white/15 text-zinc-200 hover:border-rose-400 transition cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wishlistIds.includes(product.id)
                            ? "text-rose-400 fill-rose-400"
                            : "text-zinc-300"
                        }`}
                      />
                    </button>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] bg-black/70 text-zinc-200 flex items-center gap-1 backdrop-blur-sm">
                      <Star className="w-3 h-3 text-[#C8A461] fill-[#C8A461]" />
                      {product.rating_avg.toFixed(2)} ({product.rating_count})
                    </span>
                  </div>

                  <div className="p-6 flex flex-col flex-1">
                    <div className="flex items-center justify-between text-xs text-[#C8A461] mb-2">
                      <span>{product.category_name_ar}</span>
                      <span className="text-zinc-500">المتوفر: {product.stock_qty}</span>
                    </div>

                    <h4 className="font-serif text-xl font-bold text-white mb-1.5">
                      {product.name_ar}
                    </h4>
                    <p className="text-xs text-zinc-400 leading-relaxed mb-4 line-clamp-2">
                      {product.subtitle_ar}
                    </p>

                    <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-lg font-extrabold text-[#F5DFAA]">
                          {formatSar(product.price_minor)}
                        </div>
                        {product.compare_at_minor && (
                          <div className="text-xs text-zinc-500 line-through">
                            {formatSar(product.compare_at_minor)}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {attrs.engraving && (
                          <button
                            onClick={() => {
                              setActiveProduct(product);
                              setEngravingInput("");
                            }}
                            title="تخصيص ونقش الاسم"
                            className="p-2.5 rounded-xl border border-white/15 text-zinc-300 hover:border-[#C8A461] hover:text-[#F5DFAA] transition cursor-pointer"
                          >
                            <PenTool className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          disabled={product.stock_qty === 0}
                          onClick={() => addToCart(product)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C8A461] to-[#9E7B3B] text-[#09090B] font-bold text-xs px-4 py-2.5 hover:brightness-110 disabled:opacity-40 transition cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>أضف للهدية</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* AI Concierge & Build-Your-Own Gift Box */}
      <GiftConciergeAndBoxSection
        products={products}
        occasions={initialOccasions}
        formatPrice={formatSar}
        onAddProduct={(p) => addToCart(p)}
        onAddBundle={(items) => {
          items.forEach((item) => addToCart(item, "تنسيق صندوق ذواتي المخصص"));
        }}
      />

      {/* Recurring Subscriptions & Verified Photo Reviews */}
      <SubscriptionsAndReviewsSection
        reviews={initialReviews}
        formatPrice={formatSar}
        lang={lang}
      />

      {/* Gift Studio Feature Banner */}
      <section
        id="gift-studio"
        className="border-y border-white/10 bg-gradient-to-b from-[#0E0E12] to-[#09090B] py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-3 gap-8">
          <div className="rounded-3xl border border-white/10 bg-[#111115] p-7">
            <div className="w-11 h-11 rounded-2xl bg-[#C8A461]/15 text-[#C8A461] flex items-center justify-center mb-4">
              <Gift className="w-5 h-5" />
            </div>
            <h4 className="font-serif text-xl font-bold text-white mb-2">
              استوديو تغليف ذواتي
            </h4>
            <p className="text-sm text-zinc-400 leading-relaxed">
              اختر بين صناديق الأوبسيديان الأسود، المرمر العاجي، أو المخمل الزمردي مع ختم شمعي
              ذهبي وبطاقة قطنية فاخرة.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#111115] p-7">
            <div className="w-11 h-11 rounded-2xl bg-[#C8A461]/15 text-[#C8A461] flex items-center justify-center mb-4">
              <EyeOff className="w-5 h-5" />
            </div>
            <h4 className="font-serif text-xl font-bold text-white mb-2">
              خصوصية الإهداء التامة
            </h4>
            <p className="text-sm text-zinc-400 leading-relaxed">
              بضغطة زر نُصدر فاتورة إهداء بدون أسعار للمستلم، مع إرسال رابط تتبع خاص بك
              لمتابعة لحظة وصول الهدية.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#111115] p-7">
            <div className="w-11 h-11 rounded-2xl bg-[#C8A461]/15 text-[#C8A461] flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="font-serif text-xl font-bold text-white mb-2">
              بنية أمنية وقابلة للتوسع
            </h4>
            <p className="text-sm text-zinc-400 leading-relaxed">
              حساب الأسعار والضرائب وحجز المخزون يتم بالكامل على الخادم بمعاملات ذرية (ACID)
              ومفاتيح منع التكرار (Idempotency).
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/10 bg-[#070709] py-10 px-4 text-center">
        <p className="font-serif text-xl text-[#F5DFAA] font-bold">ذواتي — ZAWATY</p>
        <p className="text-xs text-zinc-500 mt-2">
          نظام تجارة إلكترونية وهدايا فاخرة • مصمم وفق أعلى معايير الأمان والتوسع العالمية
        </p>
      </footer>

      {/* Account, Login & Order Tracking Modal */}
      {isAccountOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111115] border border-[#C8A461]/30 rounded-3xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#C8A461]" />
                <h3 className="font-serif text-xl font-bold text-white">
                  {user ? `أهلاً، ${user.full_name}` : "حساب ذواتي وتتبع الطلبات"}
                </h3>
              </div>
              <button
                onClick={() => setIsAccountOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {user ? (
              <div className="space-y-5">
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 flex items-center justify-between">
                  <div className="text-xs space-y-1">
                    <p className="text-white font-bold">{user.full_name}</p>
                    <p className="text-zinc-400 font-mono">{user.email}</p>
                    <p className="text-[#F5DFAA] flex items-center gap-1 font-bold pt-1">
                      <Award className="w-3.5 h-3.5 text-[#C8A461]" />
                      نقاط ولاء ذواتي: {user.loyalty_points ?? 0} نقطة
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {user.role === "admin" && (
                      <Link
                        href="/admin"
                        className="rounded-xl bg-[#C8A461] text-[#09090B] font-bold text-xs px-3 py-2"
                      >
                        بوابة المدير العام
                      </Link>
                    )}
                    {(user.role === "courier" || user.role === "admin") && (
                      <Link
                        href="/courier"
                        className="rounded-xl border border-[#C8A461]/40 bg-[#C8A461]/15 text-[#F5DFAA] font-bold text-xs px-3 py-2"
                      >
                        بوابة المندوب
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-950/30 text-red-300 text-xs px-3 py-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-[#F5DFAA]">طلباتي السابقة ({myOrders.length})</h4>
                  {myOrders.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-4 text-center">
                      لا توجد طلبات مرتبطة بهذا الحساب بعد.
                    </p>
                  ) : (
                    myOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="rounded-2xl border border-white/10 bg-[#16161B] p-4 space-y-2 text-xs"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-mono font-bold text-[#F5DFAA]">
                            {ord.order_number}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#C8A461]/15 text-[#F5DFAA]">
                            {ord.status}
                          </span>
                        </div>
                        <p className="text-zinc-400">
                          المستلم: {ord.recipient_name} — {ord.shipping_city}
                        </p>
                        <div className="pt-2 border-t border-white/10 flex justify-between items-center font-bold text-white">
                          <div className="flex flex-wrap items-center gap-3">
                            <Link
                              href={`/gift/${ord.tracking_token}`}
                              className="text-[11px] text-[#C8A461] hover:underline flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              بطاقة الهدية
                            </Link>
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(ord)}
                              className="text-[11px] text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              الفاتورة الضريبية
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReorder(ord)}
                              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              إعادة الطلب
                            </button>
                          </div>
                          <span className="text-emerald-400">{formatSar(ord.total_minor)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Saved Customer Profile Data */}
                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#F5DFAA] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      بياناتي المحفوظة وتفضيلاتي
                    </h4>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/30 font-bold">
                      حساب مفعّل ✓ {user.customer_tier === "royal" ? "• 👑 ملكي" : user.customer_tier === "vip" ? "• ⭐ VIP" : ""}
                    </span>
                  </div>
                  <form onSubmit={handleSaveProfile} className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={profileFullName}
                        onChange={(e) => setProfileFullName(e.target.value)}
                        placeholder="الاسم الكامل"
                        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="tel"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        placeholder="رقم الجوال"
                        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={profileCity}
                        onChange={(e) => setProfileCity(e.target.value)}
                        placeholder="المدينة الافتراضية"
                        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={profileAddress}
                        onChange={(e) => setProfileAddress(e.target.value)}
                        placeholder="العنوان الافتراضي"
                        className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {profileMsg ? (
                        <span className="text-[11px] text-emerald-400">{profileMsg}</span>
                      ) : (
                        <span className="text-[11px] text-zinc-500">يتم حفظ بياناتك لتسريع الطلبات القادمة</span>
                      )}
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="rounded-lg bg-[#C8A461] text-[#09090B] font-bold px-4 py-1.5 text-xs cursor-pointer"
                      >
                        {profileSaving ? "جاري الحفظ..." : "حفظ بياناتي"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Saved Address Book */}
                <div className="space-y-3 pt-3 border-t border-white/10">
                  <h4 className="text-sm font-bold text-[#F5DFAA] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#C8A461]" />
                    عناويني المحفوظة ({savedAddresses.length})
                  </h4>
                  <form onSubmit={handleSaveAddress} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="التسمية (المنزل / العمل)"
                      value={newAddrLabel}
                      onChange={(e) => setNewAddrLabel(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="اسم المستلم"
                      value={newAddrName}
                      onChange={(e) => setNewAddrName(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="جوال المستلم"
                      value={newAddrPhone}
                      onChange={(e) => setNewAddrPhone(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="المدينة"
                      value={newAddrCity}
                      onChange={(e) => setNewAddrCity(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="العنوان التفصيلي"
                      value={newAddrLine}
                      onChange={(e) => setNewAddrLine(e.target.value)}
                      className="col-span-2 bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <button
                      type="submit"
                      className="col-span-2 rounded-lg border border-[#C8A461]/40 bg-[#C8A461]/15 text-[#F5DFAA] font-bold py-2 text-xs cursor-pointer"
                    >
                      + حفظ عنوان جديد
                    </button>
                  </form>
                  {savedAddresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-white">{addr.label}</span>
                        <span className="text-zinc-400 mx-2">• {addr.recipient_name}</span>
                        <span className="text-[#C8A461]">{addr.city} — {addr.address_line}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Personal Occasion Reminders */}
                <div className="space-y-3 pt-3 border-t border-white/10">
                  <h4 className="text-sm font-bold text-[#F5DFAA] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#C8A461]" />
                    تقويم مناسباتي الخاصة ({occasionsList.length})
                  </h4>
                  <form onSubmit={handleAddOccasion} className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="اسم الشخص"
                      value={newOccPerson}
                      onChange={(e) => setNewOccPerson(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="المناسبة"
                      value={newOccTitle}
                      onChange={(e) => setNewOccTitle(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-[11px] text-white"
                    />
                    <div className="flex gap-1">
                      <input
                        type="date"
                        required
                        value={newOccDate}
                        onChange={(e) => setNewOccDate(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-2 text-[11px] text-white"
                      />
                      <button
                        type="submit"
                        className="px-2.5 rounded-lg bg-[#C8A461] text-[#09090B] font-bold text-xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </form>
                  <div className="space-y-1.5">
                    {occasionsList.map((occ) => (
                      <div
                        key={occ.id}
                        className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs"
                      >
                        <span>
                          <strong className="text-white">{occ.person_name}</strong> —{" "}
                          <span className="text-[#C8A461]">{occ.occasion_title}</span> (
                          {occ.event_date})
                        </span>
                        <button
                          onClick={() => handleDeleteOccasion(occ.id)}
                          className="text-zinc-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <button
                    onClick={() => setAuthMode("login")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      authMode === "login"
                        ? "bg-[#C8A461] text-[#09090B]"
                        : "bg-white/5 text-zinc-300"
                    }`}
                  >
                    تسجيل الدخول
                  </button>
                  <button
                    onClick={() => setAuthMode("register")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      authMode === "register"
                        ? "bg-[#C8A461] text-[#09090B]"
                        : "bg-white/5 text-zinc-300"
                    }`}
                  >
                    حساب جديد
                  </button>
                  <button
                    onClick={() => setAuthMode("track")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      authMode === "track"
                        ? "bg-[#C8A461] text-[#09090B]"
                        : "bg-white/5 text-zinc-300"
                    }`}
                  >
                    تتبع طلب
                  </button>
                </div>

                {authMode === "track" ? (
                  <form onSubmit={handleTrackOrder} className="space-y-3">
                    <input
                      type="text"
                      required
                      value={trackQuery}
                      onChange={(e) => setTrackQuery(e.target.value)}
                      placeholder="رقم الطلب (ZWT-...) أو رمز التتبع"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                    />
                    <input
                      type="tel"
                      required
                      value={trackPhone}
                      onChange={(e) => setTrackPhone(e.target.value)}
                      placeholder="رقم جوال المستلم (أو آخر 4 أرقام للتحقق) *"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#C8A461] text-[#09090B] font-bold py-2.5 text-xs cursor-pointer"
                    >
                      بحث عن الطلب
                    </button>
                    {trackError && <p className="text-xs text-red-400">{trackError}</p>}
                    {trackedResult && (
                      <div className="rounded-2xl border border-[#C8A461]/30 bg-black/40 p-4 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-zinc-400">رقم الطلب:</span>
                          <span className="font-mono text-[#F5DFAA] font-bold">
                            {trackedResult.order_number}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400">الحالة الحالية:</span>
                          <span className="text-emerald-400 font-bold">{trackedResult.status}</span>
                        </div>
                        <div className="pt-2 border-t border-white/10 space-y-1">
                          {trackedResult.events.map((ev, i) => (
                            <p key={i} className="text-zinc-300">
                              • {ev.note_ar}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </form>
                ) : (
                  <form onSubmit={handleAuthSubmit} className="space-y-3">
                    {authMode === "register" && (
                      <>
                        <div className="space-y-1.5">
                          <label className="block text-[11px] text-zinc-400">
                            اختر نوع الحساب:
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { id: "customer", label: "عميل (مباشر)" },
                              { id: "courier", label: "مندوب توصيل" },
                              { id: "admin", label: "مشرف / قسم" },
                            ].map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() =>
                                  setAuthRole(r.id as "customer" | "courier" | "admin")
                                }
                                className={`rounded-xl py-2 text-[11px] font-bold border transition cursor-pointer ${
                                  authRole === r.id
                                    ? "border-[#C8A461] bg-[#C8A461]/20 text-[#F5DFAA]"
                                    : "border-white/10 bg-white/5 text-zinc-400"
                                }`}
                              >
                                {r.label}
                              </button>
                            ))}
                          </div>
                          {authRole !== "customer" && (
                            <p className="text-[11px] text-[#C8A461]">
                              ملاحظة: حسابات المناديب والمشرفين لا تُفتح إلا بعد موافقة المدير العام.
                            </p>
                          )}
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="الاسم الكامل *"
                          value={authFullName}
                          onChange={(e) => setAuthFullName(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                        />
                        <input
                          type="tel"
                          placeholder="رقم الجوال"
                          value={authPhone}
                          onChange={(e) => setAuthPhone(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                        />
                      </>
                    )}
                    <input
                      type="email"
                      required
                      placeholder="البريد الإلكتروني *"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                    />
                    <input
                      type="password"
                      required
                      placeholder="كلمة المرور *"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                    />
                    {authPendingMsg && (
                      <div className="rounded-xl border border-[#C8A461]/40 bg-[#C8A461]/15 p-3 text-xs text-[#F5DFAA]">
                        {authPendingMsg}
                      </div>
                    )}
                    {authError && <p className="text-xs text-red-400">{authError}</p>}
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] to-[#C8A461] text-[#09090B] font-extrabold py-3 text-xs cursor-pointer"
                    >
                      {authLoading
                        ? "جاري التنفيذ..."
                        : authMode === "login"
                        ? "دخول"
                        : "إنشاء الحساب"}
                    </button>

                    {authMode === "login" && (
                      <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-[11px] text-zinc-400 flex items-center justify-between">
                        <span>حساب عميل VIP للتجربة السريعة:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthEmail("vip@zawaty.sa");
                            setAuthPassword("Zawaty@Vip2026");
                          }}
                          className="px-3 py-1 rounded-lg bg-[#C8A461]/20 text-[#F5DFAA] font-bold hover:bg-[#C8A461]/30 cursor-pointer"
                        >
                          تعبئة حساب VIP
                        </button>
                      </div>
                    )}
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product Detail & Specifications Modal */}
      {activeProduct && (() => {
        let pAttrs: Record<string, unknown> = {};
        try {
          pAttrs = JSON.parse(activeProduct.attributes_json || "{}") as Record<string, unknown>;
        } catch {
          pAttrs = {};
        }
        const gallery = [
          activeProduct.image_url,
          ...(Array.isArray(pAttrs.galleryUrls) ? (pAttrs.galleryUrls as string[]) : []),
        ].filter(Boolean);
        const currentPhoto = gallery[activeImageIdx] || activeProduct.image_url;
        const specs = [
          { label: "الوزن / الحجم", value: pAttrs.weightOrSize as string | undefined },
          { label: "المنشأ / الدار", value: pAttrs.origin as string | undefined },
          { label: "الأبعاد", value: pAttrs.dimensions as string | undefined },
          { label: "التجهيز والتوصيل", value: pAttrs.prepTimeAr as string | undefined },
        ].filter((s) => Boolean(s.value));

        return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121216] border border-[#C8A461]/40 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="grid sm:grid-cols-2">
              <div className="bg-[#0B0B0E] p-4 flex flex-col gap-3">
                <div className="h-72 rounded-2xl overflow-hidden bg-black relative">
                  <img
                    src={currentPhoto}
                    alt={activeProduct.name_ar}
                    className="w-full h-full object-cover"
                  />
                  {activeProduct.badge_ar && (
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-[11px] font-bold bg-[#09090B]/85 text-[#F5DFAA] border border-[#C8A461]/40">
                      {activeProduct.badge_ar}
                    </span>
                  )}
                </div>
                {gallery.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {gallery.map((gUrl, idx) => (
                      <button
                        key={`${gUrl}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`w-14 h-14 rounded-xl overflow-hidden border-2 cursor-pointer transition ${
                          activeImageIdx === idx
                            ? "border-[#C8A461]"
                            : "border-white/10 opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img src={gUrl} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-6 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-xs text-[#C8A461]">
                      {activeProduct.category_name_ar} • {activeProduct.sku}
                    </span>
                    <h4 className="font-serif text-2xl font-bold text-white mt-0.5">
                      {lang === "en" ? activeProduct.name_en : activeProduct.name_ar}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleWishlist(activeProduct.id)}
                      className="p-1.5 rounded-lg bg-white/5 text-zinc-300 hover:text-rose-400 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wishlistIds.includes(activeProduct.id) ? "fill-rose-400 text-rose-400" : ""
                        }`}
                      />
                    </button>
                    <button
                      onClick={() => setActiveProduct(null)}
                      className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed mb-4">
                  {activeProduct.description_ar}
                </p>

                {Boolean(pAttrs.contentsAr) && (
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 mb-3 text-xs">
                    <span className="text-[#F5DFAA] font-bold block mb-1">محتويات الهدية:</span>
                    <span className="text-zinc-300">{String(pAttrs.contentsAr)}</span>
                  </div>
                )}

                {specs.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {specs.map((s) => (
                      <div key={s.label} className="rounded-xl bg-black/40 border border-white/10 p-2.5 text-[11px]">
                        <span className="text-zinc-500 block">{s.label}</span>
                        <span className="text-white font-bold">{s.value}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mb-4">
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    نقش اسم أو عبارة قصيرة على الهدية (اختياري):
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={engravingInput}
                    onChange={(e) => setEngravingInput(e.target.value)}
                    placeholder="مثال: إلى الغالي عبدالله - 2026"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461]"
                  />
                </div>

                <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-xl font-extrabold text-[#F5DFAA] block">
                      {formatSar(activeProduct.price_minor)}
                    </span>
                    <span className="text-[11px] text-emerald-400">
                      {activeProduct.stock_qty > 0
                        ? `متوفر (${activeProduct.stock_qty} قطعة)`
                        : "نفدت الكمية"}
                    </span>
                  </div>
                  <button
                    disabled={activeProduct.stock_qty <= 0}
                    onClick={() => {
                      addToCart(activeProduct, engravingInput.trim() || undefined);
                      setActiveProduct(null);
                    }}
                    className="rounded-xl bg-gradient-to-r from-[#C8A461] to-[#9E7B3B] text-[#09090B] font-bold text-sm px-5 py-2.5 hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                  >
                    إضافة للسلة
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Cart & Gift Studio Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-[#0E0E12] border-r border-white/10 h-full flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#C8A461]" />
                <h3 className="font-serif text-xl font-bold text-white">
                  سلة وتنسيق الهدية
                </h3>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-xl bg-white/5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {orderSuccess ? (
                <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/20 p-6 space-y-4 text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h4 className="font-serif text-2xl font-bold text-white">
                    تم تأكيد طلبك بنجاح!
                  </h4>
                  <p className="text-sm text-zinc-300">
                    شكراً لاختيارك <span className="text-[#F5DFAA] font-bold">ذواتي</span>.
                    يتم الآن تجهيز هديتك بعناية فائقة.
                  </p>
                  <div className="rounded-2xl bg-black/40 border border-white/10 p-4 text-right space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">رقم الطلب:</span>
                      <span className="font-mono font-bold text-[#F5DFAA]">
                        {orderSuccess.order_number}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">رمز التتبع:</span>
                      <span className="font-mono text-white">{orderSuccess.tracking_token}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">الإجمالي شامل الضريبة:</span>
                      <span className="font-bold text-emerald-400">
                        {formatSar(orderSuccess.total_minor)}
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/gift/${orderSuccess.tracking_token}`}
                    className="inline-flex items-center justify-center gap-2 w-full rounded-xl border border-[#C8A461]/50 bg-[#C8A461]/15 text-[#F5DFAA] font-bold py-3 text-xs hover:bg-[#C8A461]/25 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>معاينة ومشاركة رابط كشف الهدية للمستلم</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setInvoiceOrder({
                        order_number: orderSuccess.order_number,
                        tracking_token: orderSuccess.tracking_token,
                        total_minor: orderSuccess.total_minor,
                        tax_minor: orderSuccess.tax_minor,
                        recipient_name: recipientName,
                        shipping_city: shippingCity,
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 w-full rounded-xl border border-white/15 bg-white/5 text-white font-bold py-3 text-xs hover:bg-white/10 transition cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#C8A461]" />
                    <span>عرض وطباعة الفاتورة الضريبية (PDF)</span>
                  </button>
                  <a
                    href={`https://wa.me/967777056495?text=${encodeURIComponent(
                      `طلب جديد في ذواتي رقم ${orderSuccess.order_number} - رمز التتبع ${orderSuccess.tracking_token} - الإجمالي ${formatSar(orderSuccess.total_minor)}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full rounded-xl border border-emerald-500/40 bg-emerald-600/20 text-emerald-300 font-bold py-3 text-xs hover:bg-emerald-600/30 transition"
                  >
                    <span>إرسال تأكيد الطلب عبر واتساب لـ 777056495 ↗</span>
                  </a>
                  <button
                    onClick={() => {
                      setOrderSuccess(null);
                      setIsCartOpen(false);
                    }}
                    className="w-full rounded-xl bg-[#C8A461] text-[#09090B] font-bold py-3 text-sm cursor-pointer"
                  >
                    متابعة التسوق
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <PackageCheck className="w-12 h-12 text-zinc-600 mx-auto" />
                  <p className="text-zinc-300 font-medium">سلة الهدايا فارغة حالياً</p>
                  <p className="text-xs text-zinc-500">
                    أضف منتجاً أو صندوق هدايا للبدء في تخصيص هديتك.
                  </p>
                </div>
              ) : (
                <>
                  {/* Cart Items */}
                  <div className="space-y-3">
                    {cart.map((item, idx) => (
                      <div
                        key={`${item.product.id}-${idx}`}
                        className="rounded-2xl border border-white/10 bg-[#141419] p-3.5 flex items-center gap-3.5"
                      >
                        <img
                          src={item.product.image_url}
                          alt={item.product.name_ar}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-black"
                        />
                        <div className="flex-1 min-w-0">
                          <h5 className="text-sm font-bold text-white truncate">
                            {item.product.name_ar}
                          </h5>
                          {item.customEngraving && (
                            <p className="text-[11px] text-[#C8A461] mt-0.5">
                              نقش مخصص: {item.customEngraving}
                            </p>
                          )}
                          <p className="text-xs text-[#F5DFAA] font-semibold mt-1">
                            {formatSar(item.product.price_minor * item.quantity)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/5 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => updateQty(idx, -1)}
                            className="p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold w-6 text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(idx, 1)}
                            className="p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Gift Customization */}
                  <div className="rounded-2xl border border-[#C8A461]/25 bg-[#141419] p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-sm font-bold text-[#F5DFAA] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isGift}
                          onChange={(e) => setIsGift(e.target.checked)}
                          className="accent-[#C8A461] w-4 h-4"
                        />
                        <span>تجهيز الطلب كهدية فاخرة</span>
                      </label>
                      {isGift && (
                        <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hidePrice}
                            onChange={(e) => setHidePrice(e.target.checked)}
                            className="accent-[#C8A461]"
                          />
                          <span>إخفاء السعر عن المستلم</span>
                        </label>
                      )}
                    </div>

                    {isGift && (
                      <>
                        <div className="space-y-2">
                          <p className="text-xs text-zinc-400">اختر نوع التغليف:</p>
                          <div className="grid grid-cols-1 gap-2">
                            {initialPackaging.map((pkg) => (
                              <button
                                key={pkg.id}
                                type="button"
                                onClick={() => setSelectedPackagingId(pkg.id)}
                                className={`text-right rounded-xl p-3 border transition flex items-center justify-between gap-3 cursor-pointer ${
                                  selectedPackagingId === pkg.id
                                    ? "border-[#C8A461] bg-[#C8A461]/10"
                                    : "border-white/10 bg-white/5 hover:border-white/25"
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                                    style={{ backgroundColor: pkg.swatch_hex }}
                                  />
                                  <div>
                                    <p className="text-xs font-bold text-white">{pkg.name_ar}</p>
                                    <p className="text-[11px] text-zinc-400">{pkg.description_ar}</p>
                                  </div>
                                </div>
                                <span className="text-xs font-bold text-[#F5DFAA] shrink-0">
                                  {pkg.fee_minor === 0 ? "مجاني" : formatSar(pkg.fee_minor)}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs text-zinc-400 mb-1.5">
                            رسالة بطاقة الإهداء:
                          </label>
                          <textarea
                            rows={2}
                            maxLength={350}
                            value={giftMessage}
                            onChange={(e) => setGiftMessage(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#C8A461]"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Checkout Form */}
                  <form id="zawaty-checkout-form" onSubmit={handleCheckout} className="space-y-3">
                    <p className="text-xs font-bold text-[#C8A461] flex items-center gap-1.5">
                      <Truck className="w-4 h-4" />
                      بيانات المستلم والتوصيل
                    </p>
                    {user && savedAddresses.length > 0 && (
                      <div className="rounded-xl border border-[#C8A461]/25 bg-[#C8A461]/5 p-2.5 space-y-2">
                        <span className="text-[11px] text-[#F5DFAA] font-bold block">
                          اختر من عناوينك المحفوظة:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {savedAddresses.map((addr) => (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => applySavedAddress(addr)}
                              className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:border-[#C8A461] text-[11px] text-white cursor-pointer"
                            >
                              {addr.label} ({addr.city})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="اسم المُرسِل (اختياري)"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461]"
                      />
                      <input
                        type="text"
                        required
                        placeholder="اسم المستلم *"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="tel"
                        required
                        placeholder="رقم جوال المستلم *"
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461]"
                      />
                      <input
                        type="text"
                        required
                        placeholder="المدينة *"
                        value={shippingCity}
                        onChange={(e) => setShippingCity(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#C8A461]"
                      />
                    </div>
                    <input
                      type="text"
                      required={!askRecipientAddress}
                      disabled={askRecipientAddress}
                      placeholder={
                        askRecipientAddress
                          ? "سيتم إرسال رابط للمستلم لتحديد عنوانه بسرية"
                          : "العنوان التفصيلي (الحي، الشارع، المبنى) *"
                      }
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 disabled:opacity-50 focus:outline-none focus:border-[#C8A461]"
                    />

                    <label className="flex items-center gap-2 text-xs text-[#F5DFAA] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={askRecipientAddress}
                        onChange={(e) => setAskRecipientAddress(e.target.checked)}
                        className="accent-[#C8A461]"
                      />
                      <span>لا أعرف العنوان — اسأل المستلم عن موقعه بسرية</span>
                    </label>

                    {user && !askRecipientAddress && (
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveAddressOnCheckout}
                          onChange={(e) => setSaveAddressOnCheckout(e.target.checked)}
                          className="accent-[#C8A461]"
                        />
                        <span>حفظ هذا العنوان في ملفي للطلبات القادمة</span>
                      </label>
                    )}

                    {!askRecipientAddress && (
                      <InteractiveLocationPin
                        city={shippingCity}
                        lat={deliveryLat}
                        lng={deliveryLng}
                        onSelect={(lat, lng) => {
                          setDeliveryLat(lat);
                          setDeliveryLng(lng);
                        }}
                      />
                    )}

                    {/* Delivery Date & Slot */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#C8A461]" />
                          تاريخ التوصيل
                        </label>
                        <input
                          type="date"
                          value={deliveryDate}
                          onChange={(e) => setDeliveryDate(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">فترة التوصيل</label>
                        <select
                          value={deliverySlot}
                          onChange={(e) => setDeliverySlot(e.target.value)}
                          className="w-full bg-[#18181D] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                        >
                          <option value="توصيل سريع خلال 3 ساعات">سريع (3 ساعات)</option>
                          <option value="صباحي (9:00 ص - 1:00 م)">صباحي (9ص - 1م)</option>
                          <option value="مسائي (6:00 م - 10:00 م)">مسائي (6م - 10م)</option>
                        </select>
                      </div>
                    </div>

                    {/* Coupon Input */}
                    <div className="pt-1 space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="كود الخصم (مثال: ZAWATY20)"
                          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white font-mono uppercase"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon()}
                          className="rounded-xl bg-white/10 border border-[#C8A461]/40 text-[#F5DFAA] font-bold text-xs px-4 py-2 hover:bg-[#C8A461]/20 cursor-pointer"
                        >
                          تطبيق
                        </button>
                      </div>
                      {couponMessage && (
                        <p className={`text-[11px] ${appliedCoupon ? "text-emerald-400" : "text-red-400"}`}>
                          {couponMessage}
                        </p>
                      )}
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5 text-[#C8A461]" />
                        وسيلة الدفع:
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { id: "mada", label: "مدى" },
                          { id: "apple_pay", label: "Apple Pay" },
                          { id: "card", label: "بطاقة" },
                          { id: "tabby", label: "تابي 4x" },
                        ].map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() =>
                              setPaymentMethod(pm.id as "mada" | "apple_pay" | "card" | "tabby")
                            }
                            className={`rounded-lg py-2 text-[11px] font-bold border transition cursor-pointer ${
                              paymentMethod === pm.id
                                ? "border-[#C8A461] bg-[#C8A461]/20 text-[#F5DFAA]"
                                : "border-white/10 bg-white/5 text-zinc-400"
                            }`}
                          >
                            {pm.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {orderError && (
                      <div className="rounded-xl bg-red-950/50 border border-red-500/40 p-3 text-xs text-red-200">
                        {orderError}
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && !orderSuccess && (
              <div className="p-5 border-t border-white/10 bg-[#0A0A0D] space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>المجموع الفرعي:</span>
                    <span>{formatSar(subtotalMinor)}</span>
                  </div>
                  {discountMinor > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>الخصم ({appliedCoupon?.code}):</span>
                      <span>-{formatSar(discountMinor)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-400">
                    <span>رسوم التغليف الفاخر:</span>
                    <span>{giftFeeMinor === 0 ? "مجاني" : formatSar(giftFeeMinor)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>التوصيل:</span>
                    <span>{shippingMinor === 0 ? "مجاني" : formatSar(shippingMinor)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>ضريبة القيمة المضافة (15%):</span>
                    <span>{formatSar(taxMinor)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#F5DFAA] pt-2 border-t border-white/10">
                    <span>الإجمالي النهائي:</span>
                    <span>{formatSar(grandTotalMinor)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="zawaty-checkout-form"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#F5DFAA] via-[#C8A461] to-[#9E7B3B] text-[#09090B] font-extrabold py-3.5 text-sm hover:brightness-105 disabled:opacity-50 transition cursor-pointer shadow-lg shadow-[#C8A461]/20"
                >
                  {isSubmitting ? "جاري تأكيد الطلب بأمان..." : "تأكيد وإرسال طلب الهدية"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Concierge & WhatsApp Chat */}
      <ConciergeChatWidget />

      {/* Printable VAT Tax Invoice Modal */}
      {invoiceOrder && (
        <TaxInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}
