import { z } from "zod";

export const OrderItemInputSchema = z.object({
  productId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(50),
  customEngraving: z.string().max(60).optional(),
});

export const CreateOrderSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  items: z.array(OrderItemInputSchema).min(1).max(30),
  isGift: z.boolean().default(true),
  hidePriceOnReceipt: z.boolean().default(true),
  packagingOptionId: z.string().min(1).max(64),
  giftMessage: z.string().max(350).optional(),
  senderName: z.string().max(80).optional(),
  recipientName: z.string().trim().min(2, "يرجى إدخال اسم المستلم").max(100),
  recipientPhone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{8,20}$/, "رقم الجوال غير صحيح"),
  shippingCity: z.string().trim().min(2, "يرجى إدخال المدينة").max(80),
  shippingAddress: z.string().trim().min(3, "يرجى إدخال العنوان بالتفصيل").max(250),
  couponCode: z.string().trim().max(40).optional(),
  deliverySlot: z.string().trim().max(80).optional(),
  deliveryDate: z.string().trim().max(30).optional(),
  deliveryLat: z.number().min(-90).max(90).nullable().optional(),
  deliveryLng: z.number().min(-180).max(180).nullable().optional(),
  askRecipientAddress: z.boolean().default(false),
  paymentMethod: z.enum(["apple_pay", "mada", "card", "tabby"]).default("mada"),
});

export const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, "الاسم مطلوب").max(80),
  email: z.string().trim().email("البريد الإلكتروني غير صالح").max(120),
  phone: z.string().trim().max(25).optional(),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل").max(100),
  requestedRole: z.enum(["customer", "courier", "admin"]).default("customer"),
});

export const LoginSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const AdminCreateProductSchema = z.object({
  nameAr: z.string().trim().min(2, "اسم المنتج بالعربية مطلوب").max(120),
  nameEn: z.string().trim().min(2, "اسم المنتج بالإنجليزية مطلوب").max(120),
  subtitleAr: z.string().trim().min(4, "الوصف المختصر مطلوب").max(200),
  descriptionAr: z.string().trim().min(8, "الوصف التفصيلي مطلوب").max(1200),
  categoryId: z.string().min(1),
  occasionSlug: z.string().min(1),
  productType: z.enum(["single", "bundle", "customizable"]).default("single"),
  priceSar: z.number().positive("السعر يجب أن يكون أكبر من صفر").max(500000),
  compareAtSar: z.number().positive().max(500000).nullable().optional(),
  stockQty: z.number().int().min(0).max(1000000),
  imageUrl: z.string().trim().min(1, "صورة المنتج مطلوبة").max(500),
  badgeAr: z.string().trim().max(40).nullable().optional(),
  allowEngraving: z.boolean().default(false),
  isFeatured: z.boolean().default(true),
});

export const AdminUpdateProductSchema = z.object({
  nameAr: z.string().trim().min(2).max(120).optional(),
  nameEn: z.string().trim().min(2).max(120).optional(),
  subtitleAr: z.string().trim().min(4).max(200).optional(),
  descriptionAr: z.string().trim().min(8).max(1200).optional(),
  categoryId: z.string().min(1).optional(),
  occasionSlug: z.string().min(1).optional(),
  priceSar: z.number().positive().max(500000).optional(),
  compareAtSar: z.number().positive().max(500000).nullable().optional(),
  stockQty: z.number().int().min(0).max(1000000).optional(),
  imageUrl: z.string().trim().min(1).max(500).optional(),
  badgeAr: z.string().trim().max(40).nullable().optional(),
  isFeatured: z.boolean().optional(),
});

export const AdminUpdateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "preparing_gift",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  noteAr: z.string().trim().max(250).optional(),
});

export const AdminCreateCouponSchema = z.object({
  code: z.string().trim().min(3, "كود الخصم قصير جداً").max(32),
  titleAr: z.string().trim().min(3).max(100),
  discountType: z.enum(["percent", "fixed"]),
  discountValue: z.number().positive().max(100000),
  minOrderSar: z.number().min(0).max(100000).default(0),
});

export const OccasionReminderSchema = z.object({
  personName: z.string().trim().min(2).max(80),
  occasionTitle: z.string().trim().min(2).max(80),
  eventDate: z.string().trim().min(4).max(20),
});

export const RecipientLocationUpdateSchema = z.object({
  shippingCity: z.string().trim().min(2).max(80),
  shippingAddress: z.string().trim().min(4).max(250),
  deliveryLat: z.number().min(-90).max(90).nullable().optional(),
  deliveryLng: z.number().min(-180).max(180).nullable().optional(),
});

export const CorporateInquirySchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(100),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().min(8).max(25),
  quantity: z.number().int().min(20).max(100000),
  giftTier: z.string().trim().min(2).max(100),
  logoUrl: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(600).optional(),
});

export const SubscriptionSchema = z.object({
  planCode: z.enum(["monthly_oud_roses", "weekly_hospitality", "quarterly_vip"]),
  recipientName: z.string().trim().min(2).max(100),
  recipientPhone: z.string().trim().min(8).max(25),
  shippingCity: z.string().trim().min(2).max(80),
});

export const ReviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  commentAr: z.string().trim().min(4).max(400),
  photoUrl: z.string().trim().max(500).optional(),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;
