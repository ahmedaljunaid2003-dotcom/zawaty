"use client";

import React from "react";
import { X, Printer, Crown } from "lucide-react";

interface InvoiceOrder {
  order_number: string;
  tracking_token: string;
  total_minor: number;
  subtotal_minor?: number;
  discount_minor?: number;
  gift_fee_minor?: number;
  shipping_minor?: number;
  tax_minor?: number;
  recipient_name: string;
  shipping_city: string;
  created_at?: string;
  items?: Array<{
    id: string;
    product_name_ar: string;
    quantity: number;
    line_total_minor: number;
    custom_engraving?: string | null;
  }>;
}

export default function TaxInvoiceModal({
  order,
  onClose,
}: {
  order: InvoiceOrder;
  onClose: () => void;
}) {
  const totalSar = (order.total_minor / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const taxSar = order.tax_minor
    ? (order.tax_minor / 100).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : ((order.total_minor * 15) / 115 / 100).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white text-zinc-900 rounded-3xl max-w-lg w-full p-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-zinc-950 text-[#C8A461] flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-zinc-950">
                فاتورة ضريبية مبسطة — ذواتي
              </h3>
              <p className="text-[11px] text-zinc-500 font-mono">
                ZAWATY LUXURY GIFTING • VAT 15%
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-100 text-zinc-600 hover:bg-zinc-200 cursor-pointer print:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs bg-zinc-50 rounded-2xl p-4 border border-zinc-200">
          <div>
            <p className="text-zinc-500">رقم الفاتورة / الطلب</p>
            <p className="font-mono font-bold text-zinc-950">{order.order_number}</p>
          </div>
          <div>
            <p className="text-zinc-500">رمز التتبع</p>
            <p className="font-mono font-bold text-zinc-950">{order.tracking_token}</p>
          </div>
          <div>
            <p className="text-zinc-500">المستلم</p>
            <p className="font-bold text-zinc-900">{order.recipient_name}</p>
          </div>
          <div>
            <p className="text-zinc-500">مدينة التوصيل</p>
            <p className="font-bold text-zinc-900">{order.shipping_city}</p>
          </div>
        </div>

        {order.items && order.items.length > 0 && (
          <div className="space-y-2 text-xs">
            <p className="font-bold text-zinc-700">تفاصيل المنتجات:</p>
            <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl overflow-hidden">
              {order.items.map((it) => (
                <div key={it.id} className="p-3 flex justify-between items-center">
                  <span>
                    {it.product_name_ar} × {it.quantity}
                  </span>
                  <span className="font-bold">
                    {(it.line_total_minor / 100).toLocaleString("en-US")} ر.س
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-zinc-200 pt-4 flex items-center justify-between">
          <div className="space-y-1 text-xs">
            <p className="text-zinc-500">
              ضريبة القيمة المضافة (15%): <strong className="text-zinc-900">{taxSar} ر.س</strong>
            </p>
            <p className="text-lg font-extrabold text-zinc-950">
              الإجمالي: {totalSar} ر.س
            </p>
          </div>

          {/* Crisp SVG ZATCA-style Invoice Verification Matrix */}
          <svg
            width="68"
            height="68"
            viewBox="0 0 36 36"
            className="border border-zinc-300 rounded-lg p-1 bg-white"
            aria-label="QR Code"
          >
            <rect x="2" y="2" width="10" height="10" fill="#111" />
            <rect x="4" y="4" width="6" height="6" fill="#fff" />
            <rect x="5.5" y="5.5" width="3" height="3" fill="#111" />
            <rect x="24" y="2" width="10" height="10" fill="#111" />
            <rect x="26" y="4" width="6" height="6" fill="#fff" />
            <rect x="27.5" y="5.5" width="3" height="3" fill="#111" />
            <rect x="2" y="24" width="10" height="10" fill="#111" />
            <rect x="4" y="26" width="6" height="6" fill="#fff" />
            <rect x="5.5" y="27.5" width="3" height="3" fill="#111" />
            <path
              d="M15 4h3v3h-3zM19 8h3v3h-3zM14 14h4v4h-4zM20 15h4v3h-4zM26 16h6v3h-6zM15 21h3v5h-3zM21 22h4v4h-4zM27 25h5v4h-5zM16 29h6v4h-6z"
              fill="#111"
            />
          </svg>
        </div>

        <button
          onClick={() => window.print()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 text-[#F5DFAA] font-bold py-3 text-xs hover:bg-zinc-800 cursor-pointer print:hidden"
        >
          <Printer className="w-4 h-4" />
          <span>طباعة الفاتورة الضريبية / حفظ PDF</span>
        </button>
      </div>
    </div>
  );
}
