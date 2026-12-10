import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { hashPassword, verifyPassword } from "./auth";

const DB_DIR = process.env.VERCEL
  ? path.join("/tmp", "zawaty-database")
  : path.join(process.cwd(), "database");
const DB_PATH = path.join(DB_DIR, "zawaty.db");

declare global {
  var __zawatyDb: DatabaseSync | undefined;
}

function getDb(): DatabaseSync {
  if (globalThis.__zawatyDb) {
    return globalThis.__zawatyDb;
  }

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  initSchema(db);
  seedIfEmpty(db);

  globalThis.__zawatyDb = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'courier', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS occasions (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES categories(id),
      occasion_slug TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      subtitle_ar TEXT NOT NULL,
      description_ar TEXT NOT NULL,
      product_type TEXT NOT NULL CHECK (product_type IN ('single', 'bundle', 'customizable')),
      price_minor INTEGER NOT NULL CHECK (price_minor >= 0),
      compare_at_minor INTEGER,
      currency_code TEXT NOT NULL DEFAULT 'SAR',
      image_url TEXT NOT NULL,
      badge_ar TEXT,
      attributes_json TEXT NOT NULL DEFAULT '{}',
      stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
      is_featured INTEGER NOT NULL DEFAULT 0,
      rating_avg REAL NOT NULL DEFAULT 4.9,
      rating_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_occasion ON products(occasion_slug);

    CREATE TABLE IF NOT EXISTS gift_packaging_options (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      description_ar TEXT NOT NULL,
      swatch_hex TEXT NOT NULL,
      fee_minor INTEGER NOT NULL DEFAULT 0 CHECK (fee_minor >= 0)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      tracking_token TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'confirmed',
      currency_code TEXT NOT NULL DEFAULT 'SAR',
      subtotal_minor INTEGER NOT NULL,
      gift_fee_minor INTEGER NOT NULL DEFAULT 0,
      shipping_minor INTEGER NOT NULL DEFAULT 0,
      tax_minor INTEGER NOT NULL DEFAULT 0,
      total_minor INTEGER NOT NULL,
      is_gift INTEGER NOT NULL DEFAULT 1,
      hide_price_on_receipt INTEGER NOT NULL DEFAULT 1,
      packaging_option_id TEXT REFERENCES gift_packaging_options(id),
      gift_message TEXT,
      sender_name TEXT,
      recipient_name TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      product_name_ar TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price_minor INTEGER NOT NULL,
      line_total_minor INTEGER NOT NULL,
      custom_engraving TEXT
    );

    CREATE TABLE IF NOT EXISTS order_events (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      note_ar TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title_ar TEXT NOT NULL,
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
      discount_value INTEGER NOT NULL CHECK (discount_value > 0),
      min_order_minor INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      usage_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS occasion_reminders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      person_name TEXT NOT NULL,
      occasion_title TEXT NOT NULL,
      event_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications_log (
      id TEXT PRIMARY KEY,
      order_id TEXT REFERENCES orders(id) ON DELETE CASCADE,
      audience TEXT NOT NULL CHECK (audience IN ('sender', 'recipient', 'admin', 'courier')),
      channel TEXT NOT NULL DEFAULT 'whatsapp',
      recipient_target TEXT NOT NULL,
      message_ar TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'dispatched',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      reference_id TEXT NOT NULL UNIQUE,
      amount_minor INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid',
      signature_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS corporate_inquiries (
      id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      gift_tier TEXT NOT NULL,
      estimated_total_minor INTEGER NOT NULL,
      logo_url TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gift_subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      plan_code TEXT NOT NULL,
      plan_title_ar TEXT NOT NULL,
      price_minor INTEGER NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment_ar TEXT NOT NULL,
      photo_url TEXT,
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      city TEXT NOT NULL,
      address_line TEXT NOT NULL,
      delivery_lat REAL,
      delivery_lng REAL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_wishlist (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, product_id)
    );
  `);

  // Safe migrations for existing tables
  const userCols = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  const addUserCol = (name: string, def: string) => {
    if (!userCols.some((c) => c.name === name)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${name} ${def};`);
    }
  };
  addUserCol("loyalty_points", "INTEGER NOT NULL DEFAULT 0");
  addUserCol("approval_status", "TEXT NOT NULL DEFAULT 'approved'");
  addUserCol("default_city", "TEXT");
  addUserCol("default_address", "TEXT");
  addUserCol("preferred_currency", "TEXT NOT NULL DEFAULT 'SAR'");
  addUserCol("customer_tier", "TEXT NOT NULL DEFAULT 'standard'");
  addUserCol("admin_notes", "TEXT");

  const cols = db.prepare("PRAGMA table_info(orders)").all() as Array<{ name: string }>;
  const addOrderCol = (name: string, def: string) => {
    if (!cols.some((c) => c.name === name)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${name} ${def};`);
    }
  };
  addOrderCol("user_id", "TEXT REFERENCES users(id) ON DELETE SET NULL");
  addOrderCol("coupon_code", "TEXT");
  addOrderCol("discount_minor", "INTEGER NOT NULL DEFAULT 0");
  addOrderCol("delivery_slot", "TEXT");
  addOrderCol("delivery_date", "TEXT");
  addOrderCol("delivery_lat", "REAL");
  addOrderCol("delivery_lng", "REAL");
  addOrderCol("ask_recipient_address", "INTEGER NOT NULL DEFAULT 0");
  addOrderCol("payment_method", "TEXT NOT NULL DEFAULT 'mada'");
  addOrderCol("delivery_proof_url", "TEXT");
  addOrderCol("delivered_at", "TEXT");
  addOrderCol("delivered_by", "TEXT");

  // Ensure users table allows 'courier' role if migrated from older schema
  const usersSql = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get() as { sql: string } | undefined;
  if (usersSql?.sql && !usersSql.sql.includes("courier")) {
    db.exec("PRAGMA foreign_keys = OFF;");
    db.exec(`
      CREATE TABLE users_new (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'courier', 'admin')),
        loyalty_points INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO users_new (id, full_name, email, phone, password_hash, role, loyalty_points, created_at)
      SELECT id, full_name, email, phone, password_hash, role, COALESCE(loyalty_points, 0), created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
    `);
    db.exec("PRAGMA foreign_keys = ON;");
  }
}

function seedIfEmpty(db: DatabaseSync) {
  const userRow = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (userRow.cnt === 0) {
    const insertUser = db.prepare(
      "INSERT INTO users (id, full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)"
    );
    insertUser.run(
      "usr-admin-1",
      "أفنان — المدير العام",
      "afnan@zawaty.sa",
      "+967777056495",
      hashPassword("2003"),
      "admin"
    );
    insertUser.run(
      "usr-vip-1",
      "عبدالله الفيصل",
      "vip@zawaty.sa",
      "+966555123456",
      hashPassword("Zawaty@Vip2026"),
      "customer"
    );
  }

  // Ensure General Manager account is updated to Afnan's official credentials if still on old seed
  const oldAdmin = db.prepare("SELECT id FROM users WHERE id = 'usr-admin-1' AND email = 'admin@zawaty.sa'").get();
  if (oldAdmin) {
    db.prepare(
      "UPDATE users SET full_name = ?, email = ?, phone = ?, password_hash = ? WHERE id = 'usr-admin-1'"
    ).run("أفنان — المدير العام", "afnan@zawaty.sa", "+967777056495", hashPassword("2003"));
  }

  const hasCourier = db.prepare("SELECT id FROM users WHERE email = 'courier@zawaty.sa'").get();
  if (!hasCourier) {
    db.prepare(
      "INSERT INTO users (id, full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(
      "usr-courier-1",
      "فهد المندوب — فريق التوصيل",
      "courier@zawaty.sa",
      "+966509998877",
      hashPassword("Zawaty@Courier2026"),
      "courier"
    );
  }

  const couponRow = db.prepare("SELECT COUNT(*) as cnt FROM coupons").get() as { cnt: number };
  if (couponRow.cnt === 0) {
    const insCoupon = db.prepare(
      "INSERT INTO coupons (id, code, title_ar, discount_type, discount_value, min_order_minor, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)"
    );
    insCoupon.run("cpn-1", "ZAWATY20", "خصم 20% على جميع الهدايا الفاخرة", "percent", 20, 0);
    insCoupon.run("cpn-2", "VIP100", "خصم 100 ر.س للطلبات فوق 500 ر.س", "fixed", 10000, 50000);
    insCoupon.run("cpn-3", "ROYAL15", "خصم 15% لموسم الأفراح والمناسبات", "percent", 15, 25000);
  }

  const row = db.prepare("SELECT COUNT(*) as cnt FROM products").get() as { cnt: number };
  if (row.cnt === 0) {
    const categories = [
      { id: "cat-oud", slug: "oud-perfumes", name_ar: "العطور والعود الملكي", name_en: "Royal Oud & Perfumes", sort_order: 1 },
      { id: "cat-boxes", slug: "luxury-boxes", name_ar: "صناديق الهدايا الفاخرة", name_en: "Luxury Gift Boxes", sort_order: 2 },
      { id: "cat-sweets", slug: "artisan-chocolates", name_ar: "الشوكولاتة والضيافة", name_en: "Artisan Chocolates", sort_order: 3 },
      { id: "cat-roses", slug: "eternal-roses", name_ar: "الورود الخالدة والتحف", name_en: "Eternal Roses & Keepsakes", sort_order: 4 },
      { id: "cat-exec", slug: "executive-gifts", name_ar: "هدايا كبار الشخصيات", name_en: "Executive Gifts", sort_order: 5 },
    ];

    const insertCat = db.prepare(
      "INSERT INTO categories (id, slug, name_ar, name_en, sort_order) VALUES (?, ?, ?, ?, ?)"
    );
    for (const c of categories) {
      insertCat.run(c.id, c.slug, c.name_ar, c.name_en, c.sort_order);
    }

    const occasions = [
      { id: "occ-all", slug: "all", name_ar: "جميع المناسبات", name_en: "All Occasions", sort_order: 0 },
      { id: "occ-wedding", slug: "wedding", name_ar: "زفاف وملكة", name_en: "Weddings", sort_order: 1 },
      { id: "occ-vip", slug: "vip", name_ar: "تهنئة وكبار الشخصيات", name_en: "VIP & Appreciation", sort_order: 2 },
      { id: "occ-grad", slug: "graduation", name_ar: "تخرج ونجاح", name_en: "Graduation", sort_order: 3 },
      { id: "occ-eid", slug: "eid", name_ar: "أعياد ومناسبات خاصة", name_en: "Eid & Celebrations", sort_order: 4 },
    ];

    const insertOcc = db.prepare(
      "INSERT INTO occasions (id, slug, name_ar, name_en, sort_order) VALUES (?, ?, ?, ?, ?)"
    );
    for (const o of occasions) {
      insertOcc.run(o.id, o.slug, o.name_ar, o.name_en, o.sort_order);
    }

    const packaging = [
      {
        id: "pkg-obsidian",
        code: "OBSIDIAN_GOLD",
        name_ar: "صندوق الأوبسيديان الأسود وشريط الذهب",
        description_ar: "تغليف مخملي فاخر أسود مطفي مع ختم شمعي ذهبي وبطاقة قطنية",
        swatch_hex: "#141417",
        fee_minor: 4500,
      },
      {
        id: "pkg-alabaster",
        code: "ALABASTER_SILK",
        name_ar: "صندوق المرمر العاجي والحرير",
        description_ar: "ورق مقوى فرنسي بلون العاج مع شريط حرير شامبين",
        swatch_hex: "#EAE2D3",
        fee_minor: 3500,
      },
      {
        id: "pkg-emerald",
        code: "EMERALD_ROYAL",
        name_ar: "تغليف الزمرد الملكي",
        description_ar: "مخمل زمردي داكن مع لمسات برونزية وبطاقة إهداء مذهبة",
        swatch_hex: "#123524",
        fee_minor: 5500,
      },
      {
        id: "pkg-classic",
        code: "CLASSIC_SIGNATURE",
        name_ar: "تغليف ذواتي الكلاسيكي (مجاني)",
        description_ar: "تغليف أنيق بختم ذواتي مع بطاقة إهداء فاخرة",
        swatch_hex: "#C8A461",
        fee_minor: 0,
      },
    ];

    const insertPkg = db.prepare(
      "INSERT INTO gift_packaging_options (id, code, name_ar, description_ar, swatch_hex, fee_minor) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const p of packaging) {
      insertPkg.run(p.id, p.code, p.name_ar, p.description_ar, p.swatch_hex, p.fee_minor);
    }

    const products = [
      {
        id: "prod-1",
        category_id: "cat-oud",
        occasion_slug: "vip",
        slug: "royal-oud-amber-elixir",
        sku: "ZWT-OUD-001",
        name_ar: "إكسير العود الملكي والعنبر",
        name_en: "Royal Oud & Amber Elixir",
        subtitle_ar: "زجاجة كريستال مقطوع يدوياً داخل صندوق خشب الجوز",
        description_ar: "مزيج نادر من دهن العود الكمبودي المعتق والعنبر الأبيض مع نفحات الزعفران والورد الطائفي، مقدم في قارورة كريستالية فاخرة.",
        product_type: "customizable",
        price_minor: 89000,
        compare_at_minor: 105000,
        image_url: "/images/oud-perfume.jpg",
        badge_ar: "الأكثر طلباً",
        attributes_json: JSON.stringify({ volume: "100 مل", origin: "كمبوديا والطائف", engraving: true }),
        stock_qty: 42,
        is_featured: 1,
        rating_avg: 4.98,
        rating_count: 184,
      },
      {
        id: "prod-2",
        category_id: "cat-boxes",
        occasion_slug: "wedding",
        slug: "sovereign-obsidian-gift-trunk",
        sku: "ZWT-BOX-002",
        name_ar: "صندوق ذواتي السيادي الكامل",
        name_en: "Zawaty Sovereign Gift Trunk",
        subtitle_ar: "باقة متكاملة: عطر عود + مبخرة نحاسية + شوكولاتة مذهبة",
        description_ar: "صندوق هدايا استثنائي يجمع بين الفخامة والذوق الرفيع، مصمم خصيصاً للمناسبات الكبرى والزفاف وتكريم الشخصيات الهامة.",
        product_type: "bundle",
        price_minor: 145000,
        compare_at_minor: 169000,
        image_url: "/images/sovereign-box.jpg",
        badge_ar: "إصدار حصري",
        attributes_json: JSON.stringify({ pieces: "4 قطع فاخرة", box_material: "مخمل وخشب", engraving: true }),
        stock_qty: 18,
        is_featured: 1,
        rating_avg: 5.0,
        rating_count: 96,
      },
      {
        id: "prod-3",
        category_id: "cat-sweets",
        occasion_slug: "eid",
        slug: "belgian-gold-praline-collection",
        sku: "ZWT-SWT-003",
        name_ar: "مجموعة البرالين البلجيكي وورق الذهب",
        name_en: "Belgian Gold Praline Collection",
        subtitle_ar: "36 قطعة محضرة يدوياً بنكهات الهيل والقهوة العربية والفستق",
        description_ar: "شوكولاتة بلجيكية فاخرة محشوة بأجود أنواع التمور الملكية والمكسرات المحمصة، مزينة برقائق الذهب الصالح للأكل.",
        product_type: "single",
        price_minor: 36000,
        compare_at_minor: null,
        image_url: "/images/artisan-chocolates.jpg",
        badge_ar: "جديد الموسم",
        attributes_json: JSON.stringify({ pieces: "36 قطعة", weight: "650 جم", allergens: "مكسرات" }),
        stock_qty: 85,
        is_featured: 1,
        rating_avg: 4.92,
        rating_count: 241,
      },
      {
        id: "prod-4",
        category_id: "cat-roses",
        occasion_slug: "wedding",
        slug: "eternal-crimson-rose-dome",
        sku: "ZWT-ROS-004",
        name_ar: "قبة الورد الخالد الكريستالية",
        name_en: "Eternal Crimson Rose Dome",
        subtitle_ar: "ورود طبيعية معالجة تدوم 3 سنوات على قاعدة نحاس مصقول",
        description_ar: "تنسيق فني من الورود الطبيعية المحفوظة بعناية داخل قبة زجاجية نقية مع إضاءة دافئة مدمجة وختم نحاسي قابل للنقش.",
        product_type: "customizable",
        price_minor: 54000,
        compare_at_minor: 62000,
        image_url: "/images/preserved-roses.jpg",
        badge_ar: "هدية رومانسية",
        attributes_json: JSON.stringify({ lifespan: "3+ سنوات", height: "28 سم", engraving: true }),
        stock_qty: 31,
        is_featured: 1,
        rating_avg: 4.95,
        rating_count: 152,
      },
      {
        id: "prod-5",
        category_id: "cat-exec",
        occasion_slug: "graduation",
        slug: "executive-leather-calligraphy-set",
        sku: "ZWT-EXC-005",
        name_ar: "طقم القلم المذهب والجلد الإيطالي",
        name_en: "Executive Leather & Gold Pen Set",
        subtitle_ar: "مفكرة جلد طبيعي مخيطة يدوياً مع قلم حبر بريشة ذهبية",
        description_ar: "هدية مثالية للتخرج والترقيات وكبار التنفيذيين، تجمع بين دقة الصناعة الإيطالية وإمكانية حفر اسم المستلم بالليزر.",
        product_type: "customizable",
        price_minor: 68000,
        compare_at_minor: null,
        image_url: "/images/executive-set.jpg",
        badge_ar: "حفر مجاني",
        attributes_json: JSON.stringify({ material: "جلد طبيعي 100%", nib: "18K Gold Plated", engraving: true }),
        stock_qty: 27,
        is_featured: 1,
        rating_avg: 4.94,
        rating_count: 78,
      },
      {
        id: "prod-6",
        category_id: "cat-boxes",
        occasion_slug: "vip",
        slug: "cashmere-saffron-heritage-hamper",
        sku: "ZWT-BOX-006",
        name_ar: "سلة التراث: شال كشميري وزعفران ملكي",
        name_en: "Cashmere & Royal Saffron Hamper",
        subtitle_ar: "شال كشمير نقي مع زعفران سوبر نقيل وعسل السدر",
        description_ar: "توليفة دافئة وراقية تعبر عن الكرم والأصالة، موضوعة في صندوق جلدي فاخر مع بطاقة إهداء مكتوبة بخط عربي أنيق.",
        product_type: "bundle",
        price_minor: 118000,
        compare_at_minor: 132000,
        image_url: "/images/heritage-hamper.jpg",
        badge_ar: "فاخر جداً",
        attributes_json: JSON.stringify({ fabric: "كشمير 100%", saffron: "10 جم نقيل", engraving: false }),
        stock_qty: 14,
        is_featured: 0,
        rating_avg: 4.97,
        rating_count: 63,
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        id, category_id, occasion_slug, slug, sku, name_ar, name_en,
        subtitle_ar, description_ar, product_type, price_minor, compare_at_minor,
        currency_code, image_url, badge_ar, attributes_json, stock_qty, is_featured,
        rating_avg, rating_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SAR', ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of products) {
      insertProd.run(
        p.id, p.category_id, p.occasion_slug, p.slug, p.sku, p.name_ar, p.name_en,
        p.subtitle_ar, p.description_ar, p.product_type, p.price_minor, p.compare_at_minor,
        p.image_url, p.badge_ar, p.attributes_json, p.stock_qty, p.is_featured,
        p.rating_avg, p.rating_count
      );
    }
  }

  // Ensure new luxury collections exist on both fresh and upgraded databases
  const has7 = db.prepare("SELECT id FROM products WHERE id = 'prod-7'").get();
  if (!has7) {
    db.prepare(`
      INSERT INTO products (
        id, category_id, occasion_slug, slug, sku, name_ar, name_en,
        subtitle_ar, description_ar, product_type, price_minor, compare_at_minor,
        currency_code, image_url, badge_ar, attributes_json, stock_qty, is_featured,
        rating_avg, rating_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SAR', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "prod-7",
      "cat-oud",
      "eid",
      "crystal-amber-luxury-candle",
      "ZWT-CND-007",
      "شمعة الكريستال والعنبر الليلية",
      "Crystal Amber Luxury Candle",
      "شمع صويا طبيعي معطر بالعود والياسمين في إناء كريستال",
      "شمعة فاخرة تدوم 70 ساعة من العبق الهادئ، مثالية لإهداء الأصدقاء وتزيين المجالس الراقية.",
      "single",
      29000,
      35000,
      "/images/crystal-candle.jpg",
      "وصل حديثاً",
      JSON.stringify({ burn_time: "70 ساعة", weight: "400 جم", engraving: false }),
      48,
      1,
      4.96,
      54
    );
  }

  const has8 = db.prepare("SELECT id FROM products WHERE id = 'prod-8'").get();
  if (!has8) {
    db.prepare(`
      INSERT INTO products (
        id, category_id, occasion_slug, slug, sku, name_ar, name_en,
        subtitle_ar, description_ar, product_type, price_minor, compare_at_minor,
        currency_code, image_url, badge_ar, attributes_json, stock_qty, is_featured,
        rating_avg, rating_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SAR', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "prod-8",
      "cat-roses",
      "wedding",
      "royal-velvet-jewelry-keepsake",
      "ZWT-KPS-008",
      "صندوق المجوهرات والتذكارات الملكي",
      "Royal Velvet Jewelry Keepsake",
      "صندوق مخملي مبطن لحفظ المجوهرات والساعات مع نقش الاسم",
      "تحفة فنية لحفظ أثمن المقتنيات والمجوهرات، مصمم بتفاصيل ذهبية أنيقة وقابل للنقش الخاص.",
      "customizable",
      76000,
      88000,
      "/images/jewelry-keepsake.jpg",
      "هدية فاخرة",
      JSON.stringify({ material: "مخمل إيطالي", compartments: "6 أقسام", engraving: true }),
      22,
      1,
      4.99,
      41
    );
  }

  // Seed product reviews after products exist to satisfy foreign key constraints
  const revRow = db.prepare("SELECT COUNT(*) as cnt FROM product_reviews").get() as { cnt: number };
  if (revRow.cnt === 0) {
    const insRev = db.prepare(
      "INSERT INTO product_reviews (id, product_id, author_name, rating, comment_ar, photo_url, is_verified) VALUES (?, ?, ?, ?, ?, ?, 1)"
    );
    insRev.run(
      "rev-1",
      "prod-2",
      "نورة العتيبي",
      5,
      "التغليف السيادي كان مبهراً لدرجة أن المستلم ظن أنها هدية ملكية! دقة في الموعد ورائحة العود فاخرة.",
      "/images/sovereign-box.jpg"
    );
    insRev.run(
      "rev-2",
      "prod-1",
      "سلطان الدوسري",
      5,
      "طلبت إكسير العود مع نقش الاسم ووصلت خلال 3 ساعات مع إخفاء السعر. خدمة ترفع الرأس.",
      "/images/oud-perfume.jpg"
    );
    insRev.run(
      "rev-3",
      "prod-4",
      "لمياء الشهري",
      5,
      "قبة الورد الخالد وصلت بنفس الصورة وأجمل، وبطاقة الإهداء الرقمية أضافت لمسة رائعة.",
      "/images/preserved-roses.jpg"
    );
  }
}

export interface UserRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: "customer" | "courier" | "admin";
  approval_status?: "pending" | "approved" | "suspended";
  loyalty_points?: number;
  default_city?: string | null;
  default_address?: string | null;
  preferred_currency?: "SAR" | "AED" | "USD";
  customer_tier?: "standard" | "vip" | "royal";
  admin_notes?: string | null;
  orders_count?: number;
  total_spent_minor?: number;
  addresses_count?: number;
  wishlist_count?: number;
  created_at: string;
}

export interface CustomerAddressRecord {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  recipient_phone: string;
  city: string;
  address_line: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  is_default: number;
  created_at: string;
}

export interface ProductRecord {
  id: string;
  category_id: string;
  category_name_ar: string;
  occasion_slug: string;
  slug: string;
  sku: string;
  name_ar: string;
  name_en: string;
  subtitle_ar: string;
  description_ar: string;
  product_type: string;
  price_minor: number;
  compare_at_minor: number | null;
  currency_code: string;
  image_url: string;
  badge_ar: string | null;
  attributes_json: string;
  stock_qty: number;
  is_featured: number;
  rating_avg: number;
  rating_count: number;
}

export interface PackagingOptionRecord {
  id: string;
  code: string;
  name_ar: string;
  description_ar: string;
  swatch_hex: string;
  fee_minor: number;
}

export interface CategoryRecord {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
}

export interface OccasionRecord {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
}

export function registerUser(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  requestedRole?: "customer" | "courier" | "admin";
}): UserRecord {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
  if (exists) {
    throw new Error("البريد الإلكتروني مسجل مسبقاً");
  }
  const role = input.requestedRole ?? "customer";
  // Only 'customer' is auto-approved; 'courier' and 'admin' require General Manager approval!
  const approvalStatus = role === "customer" ? "approved" : "pending";

  const id = `usr-${crypto.randomUUID()}`;
  const passwordHash = hashPassword(input.password);
  db.prepare(
    "INSERT INTO users (id, full_name, email, phone, password_hash, role, approval_status) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    input.fullName.trim(),
    normalizedEmail,
    input.phone?.trim() || null,
    passwordHash,
    role,
    approvalStatus
  );

  if (approvalStatus === "pending") {
    db.prepare(
      "INSERT INTO notifications_log (id, order_id, audience, channel, recipient_target, message_ar, status) VALUES (?, NULL, 'admin', 'whatsapp', '777056495', ?, 'dispatched')"
    ).run(
      crypto.randomUUID(),
      `طلب تفعيل حساب جديد (${role === "courier" ? "مندوب توصيل" : "مشرف/مدير"}): ${input.fullName.trim()} - ${normalizedEmail}`
    );
  }

  const user = db
    .prepare(
      "SELECT id, full_name, email, phone, role, approval_status, loyalty_points, default_city, default_address, COALESCE(preferred_currency, 'SAR') AS preferred_currency, COALESCE(customer_tier, 'standard') AS customer_tier, created_at FROM users WHERE id = ?"
    )
    .get(id) as Record<string, unknown>;
  return { ...user } as unknown as UserRecord;
}

export function authenticateUser(email: string, password: string): UserRecord {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare(
      "SELECT id, full_name, email, phone, password_hash, role, approval_status, loyalty_points, default_city, default_address, COALESCE(preferred_currency, 'SAR') AS preferred_currency, COALESCE(customer_tier, 'standard') AS customer_tier, created_at FROM users WHERE email = ?"
    )
    .get(normalizedEmail) as (UserRecord & { password_hash: string }) | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  }

  if (row.approval_status === "pending") {
    throw new Error("حسابك قيد المراجعة وبانتظار موافقة المدير العام قبل الدخول.");
  }
  if (row.approval_status === "suspended") {
    throw new Error("تم إيقاف هذا الحساب من قبل المدير العام.");
  }

  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    approval_status: row.approval_status ?? "approved",
    loyalty_points: row.loyalty_points ?? 0,
    default_city: row.default_city ?? null,
    default_address: row.default_address ?? null,
    preferred_currency: (row.preferred_currency as "SAR" | "AED" | "USD") ?? "SAR",
    customer_tier: (row.customer_tier as "standard" | "vip" | "royal") ?? "standard",
    created_at: row.created_at,
  };
}

export function createSession(userId: string): string {
  const db = getDb();
  const sessionId = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(
    sessionId,
    userId,
    expiresAt
  );
  return sessionId;
}

export function getUserBySessionId(sessionId: string): UserRecord | null {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT u.id, u.full_name, u.email, u.phone, u.role, COALESCE(u.approval_status, 'approved') AS approval_status,
             COALESCE(u.loyalty_points, 0) AS loyalty_points, u.default_city, u.default_address,
             COALESCE(u.preferred_currency, 'SAR') AS preferred_currency,
             COALESCE(u.customer_tier, 'standard') AS customer_tier, u.created_at, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `)
    .get(sessionId) as (UserRecord & { expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
    return null;
  }
  if (row.approval_status === "suspended") {
    return null;
  }

  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    approval_status: row.approval_status ?? "approved",
    loyalty_points: row.loyalty_points ?? 0,
    default_city: row.default_city ?? null,
    default_address: row.default_address ?? null,
    preferred_currency: (row.preferred_currency as "SAR" | "AED" | "USD") ?? "SAR",
    customer_tier: (row.customer_tier as "standard" | "vip" | "royal") ?? "standard",
    created_at: row.created_at,
  };
}

export function deleteSession(sessionId: string) {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
}

export function listCatalog() {
  const db = getDb();
  const categories = db
    .prepare("SELECT id, slug, name_ar, name_en FROM categories ORDER BY sort_order ASC")
    .all()
    .map((r) => ({ ...r })) as unknown as CategoryRecord[];
  const occasions = db
    .prepare("SELECT id, slug, name_ar, name_en FROM occasions ORDER BY sort_order ASC")
    .all()
    .map((r) => ({ ...r })) as unknown as OccasionRecord[];
  const packagingOptions = db
    .prepare("SELECT id, code, name_ar, description_ar, swatch_hex, fee_minor FROM gift_packaging_options ORDER BY fee_minor DESC")
    .all()
    .map((r) => ({ ...r })) as unknown as PackagingOptionRecord[];
  const products = db
    .prepare(`
      SELECT p.*, c.name_ar AS category_name_ar
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ORDER BY p.is_featured DESC, p.created_at DESC
    `)
    .all()
    .map((r) => ({ ...r })) as unknown as ProductRecord[];

  return { categories, occasions, packagingOptions, products };
}

export function createSecureOrder(input: {
  userId?: string | null;
  idempotencyKey: string;
  items: Array<{ productId: string; quantity: number; customEngraving?: string }>;
  isGift: boolean;
  hidePriceOnReceipt: boolean;
  packagingOptionId: string;
  giftMessage?: string;
  senderName?: string;
  recipientName: string;
  recipientPhone: string;
  shippingCity: string;
  shippingAddress: string;
  couponCode?: string;
  deliverySlot?: string;
  deliveryDate?: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  askRecipientAddress?: boolean;
  paymentMethod?: string;
}) {
  const db = getDb();

  const existing = db
    .prepare("SELECT id, order_number, tracking_token, total_minor, status, created_at FROM orders WHERE idempotency_key = ?")
    .get(input.idempotencyKey) as
    | { id: string; order_number: string; tracking_token: string; total_minor: number; status: string; created_at: string }
    | undefined;

  if (existing) {
    return { order: { ...existing }, deduplicated: true };
  }

  db.exec("BEGIN IMMEDIATE;");
  try {
    const pkg = db
      .prepare("SELECT id, fee_minor FROM gift_packaging_options WHERE id = ?")
      .get(input.packagingOptionId) as { id: string; fee_minor: number } | undefined;

    if (!pkg) {
      throw new Error("خيار التغليف المختار غير موجود.");
    }

    let subtotalMinor = 0;
    const resolvedItems: Array<{
      productId: string;
      nameAr: string;
      quantity: number;
      unitPriceMinor: number;
      lineTotalMinor: number;
      customEngraving?: string;
    }> = [];

    const getProdStmt = db.prepare("SELECT id, name_ar, price_minor, stock_qty FROM products WHERE id = ?");
    const deductStockStmt = db.prepare("UPDATE products SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?");

    for (const item of input.items) {
      const prod = getProdStmt.get(item.productId) as
        | { id: string; name_ar: string; price_minor: number; stock_qty: number }
        | undefined;

      if (!prod) {
        throw new Error(`المنتج غير موجود: ${item.productId}`);
      }
      if (prod.stock_qty < item.quantity) {
        throw new Error(`الكمية المطلوبة غير متوفرة حالياً للمنتج: ${prod.name_ar}`);
      }

      const updateRes = deductStockStmt.run(item.quantity, prod.id, item.quantity);
      if (updateRes.changes === 0) {
        throw new Error(`تعذر حجز المخزون للمنتج: ${prod.name_ar}`);
      }

      const lineTotal = prod.price_minor * item.quantity;
      subtotalMinor += lineTotal;
      resolvedItems.push({
        productId: prod.id,
        nameAr: prod.name_ar,
        quantity: item.quantity,
        unitPriceMinor: prod.price_minor,
        lineTotalMinor: lineTotal,
        customEngraving: item.customEngraving?.trim() || undefined,
      });
    }

    const giftFeeMinor = input.isGift ? pkg.fee_minor : 0;
    let discountMinor = 0;
    let appliedCouponCode: string | null = null;

    if (input.couponCode?.trim()) {
      const codeNorm = input.couponCode.trim().toUpperCase();
      const coupon = db
        .prepare("SELECT * FROM coupons WHERE code = ? AND is_active = 1")
        .get(codeNorm) as
        | { id: string; code: string; discount_type: string; discount_value: number; min_order_minor: number }
        | undefined;
      if (coupon && subtotalMinor >= coupon.min_order_minor) {
        discountMinor =
          coupon.discount_type === "percent"
            ? Math.round((subtotalMinor * coupon.discount_value) / 100)
            : Math.min(subtotalMinor, coupon.discount_value);
        appliedCouponCode = coupon.code;
        db.prepare("UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?").run(coupon.id);
      }
    }

    const discountedSubtotal = Math.max(0, subtotalMinor - discountMinor);
    const shippingMinor = discountedSubtotal >= 50000 ? 0 : 3500;
    const taxMinor = Math.round((discountedSubtotal + giftFeeMinor) * 0.15);
    const totalMinor = discountedSubtotal + giftFeeMinor + shippingMinor + taxMinor;

    const orderId = crypto.randomUUID();
    const orderNumber = `ZWT-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const trackingToken = crypto.randomBytes(6).toString("hex").toUpperCase();

    db.prepare(`
      INSERT INTO orders (
        id, order_number, user_id, idempotency_key, tracking_token, status, currency_code,
        subtotal_minor, gift_fee_minor, shipping_minor, tax_minor, total_minor,
        is_gift, hide_price_on_receipt, packaging_option_id, gift_message,
        sender_name, recipient_name, recipient_phone, shipping_city, shipping_address,
        coupon_code, discount_minor, delivery_slot, delivery_date,
        delivery_lat, delivery_lng, ask_recipient_address, payment_method
      ) VALUES (?, ?, ?, ?, ?, 'confirmed', 'SAR', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      orderNumber,
      input.userId ?? null,
      input.idempotencyKey,
      trackingToken,
      subtotalMinor,
      giftFeeMinor,
      shippingMinor,
      taxMinor,
      totalMinor,
      input.isGift ? 1 : 0,
      input.hidePriceOnReceipt ? 1 : 0,
      pkg.id,
      input.giftMessage?.trim() || null,
      input.senderName?.trim() || null,
      input.recipientName.trim(),
      input.recipientPhone.trim(),
      input.shippingCity.trim(),
      input.shippingAddress.trim(),
      appliedCouponCode,
      discountMinor,
      input.deliverySlot?.trim() || "توصيل سريع خلال 3 ساعات",
      input.deliveryDate?.trim() || new Date().toISOString().slice(0, 10),
      input.deliveryLat ?? null,
      input.deliveryLng ?? null,
      input.askRecipientAddress ? 1 : 0,
      input.paymentMethod ?? "mada"
    );

    if (input.userId) {
      const earnedPoints = Math.max(10, Math.floor(totalMinor / 1000));
      db.prepare("UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?").run(
        earnedPoints,
        input.userId
      );
    }

    const insertItemStmt = db.prepare(`
      INSERT INTO order_items (
        id, order_id, product_id, product_name_ar, quantity,
        unit_price_minor, line_total_minor, custom_engraving
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const ri of resolvedItems) {
      insertItemStmt.run(
        crypto.randomUUID(),
        orderId,
        ri.productId,
        ri.nameAr,
        ri.quantity,
        ri.unitPriceMinor,
        ri.lineTotalMinor,
        ri.customEngraving ?? null
      );
    }

    db.prepare(
      "INSERT INTO order_events (id, order_id, event_type, note_ar) VALUES (?, ?, 'order_confirmed', ?)"
    ).run(
      crypto.randomUUID(),
      orderId,
      "تم تأكيد الطلب وحجز المخزون بنجاح في نظام ذواتي."
    );

    // Record payment transaction
    const payRef = `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    db.prepare(
      "INSERT INTO payment_transactions (id, order_id, provider, reference_id, amount_minor, status, signature_verified) VALUES (?, ?, ?, ?, ?, 'paid', 1)"
    ).run(crypto.randomUUID(), orderId, input.paymentMethod ?? "mada", payRef, totalMinor);

    // Queue automated notifications (Sender, Recipient, Admin)
    const insNotif = db.prepare(
      "INSERT INTO notifications_log (id, order_id, audience, channel, recipient_target, message_ar, status) VALUES (?, ?, ?, 'whatsapp', ?, ?, 'dispatched')"
    );
    insNotif.run(
      crypto.randomUUID(),
      orderId,
      "sender",
      input.senderName?.trim() || "العميل",
      `تم تأكيد طلبك رقم ${orderNumber} بقيمة ${(totalMinor / 100).toFixed(2)} ر.س. رابط كشف الهدية: /gift/${trackingToken}`
    );
    insNotif.run(
      crypto.randomUUID(),
      orderId,
      "recipient",
      input.recipientPhone.trim(),
      `أهلاً ${input.recipientName.trim()}! لديك هدية خاصة من ${input.senderName?.trim() || "محب لك"} عبر ذواتي. افتح بطاقتك: /gift/${trackingToken}`
    );
    insNotif.run(
      crypto.randomUUID(),
      orderId,
      "admin",
      "777056495",
      `تنبيه طلب جديد #${orderNumber} إلى ${input.shippingCity.trim()} (${input.deliverySlot || "توصيل سريع"}) بقيمة ${(totalMinor / 100).toFixed(2)} ر.س`
    );

    db.exec("COMMIT;");

    return {
      deduplicated: false,
      order: {
        id: orderId,
        order_number: orderNumber,
        tracking_token: trackingToken,
        subtotal_minor: subtotalMinor,
        discount_minor: discountMinor,
        coupon_code: appliedCouponCode,
        gift_fee_minor: giftFeeMinor,
        shipping_minor: shippingMinor,
        tax_minor: taxMinor,
        total_minor: totalMinor,
        status: "confirmed",
      },
    };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function listUserOrders(userId: string) {
  const db = getDb();
  const orders = db
    .prepare(`
      SELECT o.*, p.name_ar AS packaging_name_ar
      FROM orders o
      LEFT JOIN gift_packaging_options p ON p.id = o.packaging_option_id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
    `)
    .all(userId)
    .map((r) => ({ ...r })) as Array<Record<string, unknown>>;

  const itemsStmt = db.prepare(
    "SELECT id, product_name_ar, quantity, unit_price_minor, line_total_minor, custom_engraving FROM order_items WHERE order_id = ?"
  );

  return orders.map((o) => ({
    ...o,
    items: itemsStmt.all(o.id as string).map((i) => ({ ...i })),
  }));
}

export function lookupOrder(query: string, verificationPhone?: string, viewerUserId?: string) {
  const db = getDb();
  const q = query.trim().toUpperCase();
  const order = db
    .prepare(`
      SELECT o.id, o.user_id, o.order_number, o.tracking_token, o.status, o.total_minor, o.is_gift,
             o.recipient_name, o.recipient_phone, o.shipping_city, o.created_at, p.name_ar AS packaging_name_ar
      FROM orders o
      LEFT JOIN gift_packaging_options p ON p.id = o.packaging_option_id
      WHERE UPPER(o.order_number) = ? OR UPPER(o.tracking_token) = ?
    `)
    .get(q, q) as Record<string, unknown> | undefined;

  if (!order) return null;

  // Strict privacy: only the order owner OR someone who provides matching recipient phone digits can view
  const isOwner = Boolean(viewerUserId && order.user_id === viewerUserId);
  const cleanStoredPhone = String(order.recipient_phone || "").replace(/\D/g, "");
  const cleanInputPhone = String(verificationPhone || "").replace(/\D/g, "");
  const phoneMatches =
    cleanInputPhone.length >= 4 &&
    cleanStoredPhone.endsWith(cleanInputPhone.slice(-4));

  if (!isOwner && !phoneMatches) {
    throw new Error("PRIVACY_VERIFICATION_REQUIRED");
  }

  const events = db
    .prepare("SELECT event_type, note_ar, created_at FROM order_events WHERE order_id = ? ORDER BY created_at DESC")
    .all(order.id as string)
    .map((e) => ({ ...e }));

  const { user_id: _uid, recipient_phone: _rp, ...safeOrder } = order;
  void _uid;
  void _rp;
  return { ...safeOrder, events };
}

// ============================================================================
// Admin Operations (Protected by RBAC in API routes)
// ============================================================================
export function adminCreateProduct(input: {
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn?: string;
  descriptionAr: string;
  descriptionEn?: string;
  categoryId: string;
  occasionSlug: string;
  productType: "single" | "bundle" | "customizable";
  priceSar: number;
  compareAtSar?: number | null;
  stockQty: number;
  imageUrl: string;
  galleryUrls?: string[];
  badgeAr?: string | null;
  allowEngraving: boolean;
  isFeatured: boolean;
  weightOrSize?: string;
  origin?: string;
  dimensions?: string;
  contentsAr?: string;
  prepTimeAr?: string;
}) {
  const db = getDb();
  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const slugBase = input.nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${slugBase || "gift"}-${crypto.randomBytes(2).toString("hex")}`;
  const sku = `ZWT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const priceMinor = Math.round(input.priceSar * 100);
  const compareAtMinor = input.compareAtSar ? Math.round(input.compareAtSar * 100) : null;

  const attributes = {
    engraving: input.allowEngraving,
    subtitleEn: input.subtitleEn?.trim() || "",
    descriptionEn: input.descriptionEn?.trim() || "",
    galleryUrls: Array.isArray(input.galleryUrls) ? input.galleryUrls.filter(Boolean) : [],
    weightOrSize: input.weightOrSize?.trim() || "",
    origin: input.origin?.trim() || "",
    dimensions: input.dimensions?.trim() || "",
    contentsAr: input.contentsAr?.trim() || "",
    prepTimeAr: input.prepTimeAr?.trim() || "تجهيز وتغليف خلال ساعتين",
  };

  db.prepare(`
    INSERT INTO products (
      id, category_id, occasion_slug, slug, sku, name_ar, name_en,
      subtitle_ar, description_ar, product_type, price_minor, compare_at_minor,
      currency_code, image_url, badge_ar, attributes_json, stock_qty, is_featured,
      rating_avg, rating_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SAR', ?, ?, ?, ?, ?, 5.0, 1)
  `).run(
    id,
    input.categoryId,
    input.occasionSlug,
    slug,
    sku,
    input.nameAr,
    input.nameEn,
    input.subtitleAr,
    input.descriptionAr,
    input.productType,
    priceMinor,
    compareAtMinor,
    input.imageUrl,
    input.badgeAr || null,
    JSON.stringify(attributes),
    input.stockQty,
    input.isFeatured ? 1 : 0
  );

  const created = db
    .prepare(`
      SELECT p.*, c.name_ar AS category_name_ar
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.id = ?
    `)
    .get(id) as Record<string, unknown>;

  return { ...created } as unknown as ProductRecord;
}

export function adminUpdateProduct(
  productId: string,
  updates: {
    nameAr?: string;
    nameEn?: string;
    subtitleAr?: string;
    subtitleEn?: string;
    descriptionAr?: string;
    descriptionEn?: string;
    categoryId?: string;
    occasionSlug?: string;
    productType?: "single" | "bundle" | "customizable";
    priceSar?: number;
    compareAtSar?: number | null;
    stockQty?: number;
    imageUrl?: string;
    galleryUrls?: string[];
    badgeAr?: string | null;
    allowEngraving?: boolean;
    isFeatured?: boolean;
    weightOrSize?: string;
    origin?: string;
    dimensions?: string;
    contentsAr?: string;
    prepTimeAr?: string;
  }
) {
  const db = getDb();
  const prod = db
    .prepare("SELECT id, attributes_json FROM products WHERE id = ?")
    .get(productId) as { id: string; attributes_json: string } | undefined;
  if (!prod) throw new Error("المنتج غير موجود");

  if (updates.nameAr !== undefined) {
    db.prepare("UPDATE products SET name_ar = ? WHERE id = ?").run(updates.nameAr, productId);
  }
  if (updates.nameEn !== undefined) {
    db.prepare("UPDATE products SET name_en = ? WHERE id = ?").run(updates.nameEn, productId);
  }
  if (updates.subtitleAr !== undefined) {
    db.prepare("UPDATE products SET subtitle_ar = ? WHERE id = ?").run(updates.subtitleAr, productId);
  }
  if (updates.descriptionAr !== undefined) {
    db.prepare("UPDATE products SET description_ar = ? WHERE id = ?").run(updates.descriptionAr, productId);
  }
  if (updates.categoryId !== undefined) {
    db.prepare("UPDATE products SET category_id = ? WHERE id = ?").run(updates.categoryId, productId);
  }
  if (updates.occasionSlug !== undefined) {
    db.prepare("UPDATE products SET occasion_slug = ? WHERE id = ?").run(updates.occasionSlug, productId);
  }
  if (updates.productType !== undefined) {
    db.prepare("UPDATE products SET product_type = ? WHERE id = ?").run(updates.productType, productId);
  }
  if (typeof updates.priceSar === "number") {
    db.prepare("UPDATE products SET price_minor = ? WHERE id = ?").run(
      Math.round(updates.priceSar * 100),
      productId
    );
  }
  if (updates.compareAtSar !== undefined) {
    db.prepare("UPDATE products SET compare_at_minor = ? WHERE id = ?").run(
      updates.compareAtSar ? Math.round(updates.compareAtSar * 100) : null,
      productId
    );
  }
  if (typeof updates.stockQty === "number") {
    db.prepare("UPDATE products SET stock_qty = ? WHERE id = ?").run(updates.stockQty, productId);
  }
  if (updates.imageUrl !== undefined) {
    db.prepare("UPDATE products SET image_url = ? WHERE id = ?").run(updates.imageUrl, productId);
  }
  if (updates.badgeAr !== undefined) {
    db.prepare("UPDATE products SET badge_ar = ? WHERE id = ?").run(updates.badgeAr || null, productId);
  }
  if (typeof updates.isFeatured === "boolean") {
    db.prepare("UPDATE products SET is_featured = ? WHERE id = ?").run(
      updates.isFeatured ? 1 : 0,
      productId
    );
  }

  let currentAttrs: Record<string, unknown> = {};
  try {
    currentAttrs = JSON.parse(prod.attributes_json || "{}") as Record<string, unknown>;
  } catch {
    currentAttrs = {};
  }
  let attrsChanged = false;
  const setAttr = (key: string, val: unknown) => {
    if (val !== undefined) {
      currentAttrs[key] = val;
      attrsChanged = true;
    }
  };
  setAttr("engraving", updates.allowEngraving);
  setAttr("subtitleEn", updates.subtitleEn);
  setAttr("descriptionEn", updates.descriptionEn);
  setAttr("galleryUrls", updates.galleryUrls);
  setAttr("weightOrSize", updates.weightOrSize);
  setAttr("origin", updates.origin);
  setAttr("dimensions", updates.dimensions);
  setAttr("contentsAr", updates.contentsAr);
  setAttr("prepTimeAr", updates.prepTimeAr);

  if (attrsChanged) {
    db.prepare("UPDATE products SET attributes_json = ? WHERE id = ?").run(
      JSON.stringify(currentAttrs),
      productId
    );
  }
}

export function adminDeleteProduct(productId: string) {
  const db = getDb();
  const used = db
    .prepare("SELECT COUNT(*) as cnt FROM order_items WHERE product_id = ?")
    .get(productId) as { cnt: number };
  if (used.cnt > 0) {
    // Archive by setting stock to 0 rather than breaking historical order foreign keys
    db.prepare("UPDATE products SET stock_qty = 0, badge_ar = 'نفد' WHERE id = ?").run(productId);
    return { archived: true };
  }
  db.prepare("DELETE FROM products WHERE id = ?").run(productId);
  return { archived: false };
}

export function adminListAllOrders() {
  const db = getDb();
  const orders = db
    .prepare(`
      SELECT o.*, p.name_ar AS packaging_name_ar, u.email AS customer_email
      FROM orders o
      LEFT JOIN gift_packaging_options p ON p.id = o.packaging_option_id
      LEFT JOIN users u ON u.id = o.user_id
      ORDER BY o.created_at DESC
      LIMIT 100
    `)
    .all()
    .map((r) => ({ ...r })) as Array<Record<string, unknown>>;

  const itemsStmt = db.prepare(
    "SELECT id, product_name_ar, quantity, unit_price_minor, line_total_minor, custom_engraving FROM order_items WHERE order_id = ?"
  );

  return orders.map((o) => ({
    ...o,
    items: itemsStmt.all(o.id as string).map((i) => ({ ...i })),
  }));
}

export function adminUpdateOrderStatus(orderId: string, status: string, noteAr?: string) {
  const db = getDb();
  const res = db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, orderId);
  if (res.changes === 0) throw new Error("الطلب غير موجود");

  const statusLabels: Record<string, string> = {
    pending: "قيد المراجعة",
    confirmed: "تم التأكيد",
    preparing_gift: "جاري تنسيق وتغليف الهدية",
    shipped: "تم شحن الهدية",
    delivered: "تم التسليم بنجاح",
    cancelled: "تم إلغاء الطلب",
  };

  db.prepare("INSERT INTO order_events (id, order_id, event_type, note_ar) VALUES (?, ?, ?, ?)").run(
    crypto.randomUUID(),
    orderId,
    `status_${status}`,
    noteAr?.trim() || `تحديث حالة الطلب إلى: ${statusLabels[status] || status}`
  );
}

export function getAdminDashboardStats() {
  const db = getDb();
  const orderAgg = db
    .prepare("SELECT COUNT(*) as total_orders, COALESCE(SUM(total_minor), 0) as revenue_minor FROM orders WHERE status != 'cancelled'")
    .get() as { total_orders: number; revenue_minor: number };
  const prodAgg = db
    .prepare("SELECT COUNT(*) as total_products, COALESCE(SUM(CASE WHEN stock_qty <= 15 THEN 1 ELSE 0 END), 0) as low_stock FROM products")
    .get() as { total_products: number; low_stock: number };
  const custAgg = db
    .prepare("SELECT COUNT(*) as total_customers FROM users WHERE role = 'customer'")
    .get() as { total_customers: number };

  return {
    totalOrders: orderAgg.total_orders,
    revenueMinor: orderAgg.revenue_minor,
    totalProducts: prodAgg.total_products,
    lowStockCount: prodAgg.low_stock,
    totalCustomers: custAgg.total_customers,
  };
}

// ============================================================================
// Coupons, Occasion Reminders & Digital Gift Reveal
// ============================================================================
export interface CouponRecord {
  id: string;
  code: string;
  title_ar: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_minor: number;
  is_active: number;
  usage_count: number;
}

export function listPublicCoupons(): CouponRecord[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM coupons WHERE is_active = 1 ORDER BY created_at DESC")
    .all()
    .map((r) => ({ ...r })) as unknown as CouponRecord[];
}

export function validateCouponForSubtotal(code: string, subtotalMinor: number) {
  const db = getDb();
  const norm = code.trim().toUpperCase();
  const coupon = db
    .prepare("SELECT * FROM coupons WHERE code = ? AND is_active = 1")
    .get(norm) as CouponRecord | undefined;
  if (!coupon) {
    throw new Error("كود الخصم غير صحيح أو منتهي الصلاحية");
  }
  if (subtotalMinor < coupon.min_order_minor) {
    throw new Error(`الحد الأدنى لتفعيل هذا الكوبون هو ${coupon.min_order_minor / 100} ر.س`);
  }
  const discountMinor =
    coupon.discount_type === "percent"
      ? Math.round((subtotalMinor * coupon.discount_value) / 100)
      : Math.min(subtotalMinor, coupon.discount_value);

  return { coupon: { ...coupon }, discountMinor };
}

export function adminListCoupons(): CouponRecord[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM coupons ORDER BY created_at DESC")
    .all()
    .map((r) => ({ ...r })) as unknown as CouponRecord[];
}

export function adminCreateCoupon(input: {
  code: string;
  titleAr: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderSar: number;
}) {
  const db = getDb();
  const code = input.code.trim().toUpperCase();
  const exists = db.prepare("SELECT id FROM coupons WHERE code = ?").get(code);
  if (exists) throw new Error("كود الخصم موجود مسبقاً");

  const valueStored =
    input.discountType === "fixed" ? Math.round(input.discountValue * 100) : Math.round(input.discountValue);

  const id = `cpn-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    "INSERT INTO coupons (id, code, title_ar, discount_type, discount_value, min_order_minor, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)"
  ).run(id, code, input.titleAr.trim(), input.discountType, valueStored, Math.round(input.minOrderSar * 100));

  return { ...db.prepare("SELECT * FROM coupons WHERE id = ?").get(id) } as unknown as CouponRecord;
}

export function adminDeleteCoupon(id: string) {
  const db = getDb();
  db.prepare("DELETE FROM coupons WHERE id = ?").run(id);
}

export function listUserOccasions(userId: string) {
  const db = getDb();
  return db
    .prepare("SELECT id, person_name, occasion_title, event_date FROM occasion_reminders WHERE user_id = ? ORDER BY event_date ASC")
    .all(userId)
    .map((r) => ({ ...r })) as Array<{
    id: string;
    person_name: string;
    occasion_title: string;
    event_date: string;
  }>;
}

export function createUserOccasion(
  userId: string,
  input: { personName: string; occasionTitle: string; eventDate: string }
) {
  const db = getDb();
  const id = `occ-rem-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    "INSERT INTO occasion_reminders (id, user_id, person_name, occasion_title, event_date) VALUES (?, ?, ?, ?, ?)"
  ).run(id, userId, input.personName.trim(), input.occasionTitle.trim(), input.eventDate.trim());
  return { id, ...input };
}

export function deleteUserOccasion(userId: string, id: string) {
  const db = getDb();
  db.prepare("DELETE FROM occasion_reminders WHERE id = ? AND user_id = ?").run(id, userId);
}

export function getGiftRevealByToken(token: string) {
  const db = getDb();
  const t = token.trim().toUpperCase();
  const order = db
    .prepare(`
      SELECT o.id, o.order_number, o.tracking_token, o.status, o.is_gift, o.hide_price_on_receipt,
             o.gift_message, o.sender_name, o.recipient_name, o.shipping_city, o.shipping_address,
             o.delivery_slot, o.delivery_date, o.ask_recipient_address, o.created_at,
             p.name_ar AS packaging_name_ar, p.swatch_hex AS packaging_swatch_hex
      FROM orders o
      LEFT JOIN gift_packaging_options p ON p.id = o.packaging_option_id
      WHERE UPPER(o.tracking_token) = ? OR UPPER(o.order_number) = ?
    `)
    .get(t, t) as Record<string, unknown> | undefined;

  if (!order) return null;

  const items = db
    .prepare(`
      SELECT oi.id, oi.product_name_ar, oi.quantity, oi.custom_engraving, pr.image_url
      FROM order_items oi
      LEFT JOIN products pr ON pr.id = oi.product_id
      WHERE oi.order_id = ?
    `)
    .all(order.id as string)
    .map((i) => ({ ...i }));

  const events = db
    .prepare("SELECT event_type, note_ar, created_at FROM order_events WHERE order_id = ? ORDER BY created_at DESC")
    .all(order.id as string)
    .map((e) => ({ ...e }));

  return { ...order, items, events };
}

export function updateRecipientLocationByToken(
  token: string,
  input: { shippingCity: string; shippingAddress: string; deliveryLat?: number | null; deliveryLng?: number | null }
) {
  const db = getDb();
  const t = token.trim().toUpperCase();
  const order = db
    .prepare("SELECT id FROM orders WHERE UPPER(tracking_token) = ?")
    .get(t) as { id: string } | undefined;
  if (!order) throw new Error("رابط الهدية غير صالح");

  db.prepare(
    "UPDATE orders SET shipping_city = ?, shipping_address = ?, delivery_lat = ?, delivery_lng = ?, ask_recipient_address = 0 WHERE id = ?"
  ).run(
    input.shippingCity.trim(),
    input.shippingAddress.trim(),
    input.deliveryLat ?? null,
    input.deliveryLng ?? null,
    order.id
  );

  db.prepare("INSERT INTO order_events (id, order_id, event_type, note_ar) VALUES (?, ?, 'recipient_location_confirmed', ?)").run(
    crypto.randomUUID(),
    order.id,
    `قام المستلم بتأكيد موقع التوصيل: ${input.shippingCity.trim()} - ${input.shippingAddress.trim()}`
  );
}

// ============================================================================
// Courier Portal, Notifications, Corporate B2B, Subscriptions & Photo Reviews
// ============================================================================
export function listCourierDeliveries() {
  const db = getDb();
  return db
    .prepare(`
      SELECT id, order_number, tracking_token, status, recipient_name, recipient_phone,
             shipping_city, shipping_address, delivery_slot, delivery_date,
             delivery_lat, delivery_lng, delivery_proof_url, delivered_at, is_gift
      FROM orders
      WHERE status IN ('confirmed', 'preparing_gift', 'shipped', 'delivered')
      ORDER BY CASE WHEN status = 'delivered' THEN 1 ELSE 0 END ASC, created_at DESC
      LIMIT 60
    `)
    .all()
    .map((r) => ({ ...r }));
}

export function completeCourierDelivery(orderId: string, courierName: string, proofUrl: string) {
  const db = getDb();
  const order = db
    .prepare("SELECT id, order_number, tracking_token, recipient_name, recipient_phone FROM orders WHERE id = ?")
    .get(orderId) as
    | { id: string; order_number: string; tracking_token: string; recipient_name: string; recipient_phone: string }
    | undefined;
  if (!order) throw new Error("الطلب غير موجود");

  const nowIso = new Date().toISOString();
  db.prepare(
    "UPDATE orders SET status = 'delivered', delivery_proof_url = ?, delivered_at = ?, delivered_by = ? WHERE id = ?"
  ).run(proofUrl, nowIso, courierName, orderId);

  db.prepare("INSERT INTO order_events (id, order_id, event_type, note_ar) VALUES (?, ?, 'delivered_with_proof', ?)").run(
    crypto.randomUUID(),
    orderId,
    `تم تسليم الهدية بنجاح وتوثيقها بالصورة عبر المندوب (${courierName}).`
  );

  db.prepare(
    "INSERT INTO notifications_log (id, order_id, audience, channel, recipient_target, message_ar, status) VALUES (?, ?, 'sender', 'whatsapp', ?, ?, 'dispatched')"
  ).run(
    crypto.randomUUID(),
    orderId,
    order.recipient_phone,
    `تم تسليم هديتك #${order.order_number} إلى ${order.recipient_name} بنجاح مع إثبات التسليم بالصورة!`
  );
}

export function listNotificationsLog(limit = 40) {
  const db = getDb();
  return db
    .prepare("SELECT * FROM notifications_log ORDER BY created_at DESC LIMIT ?")
    .all(limit)
    .map((r) => ({ ...r }));
}

export function createCorporateInquiry(input: {
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  quantity: number;
  giftTier: string;
  logoUrl?: string;
  notes?: string;
}) {
  const db = getDb();
  const unitPriceMinor =
    input.giftTier === "sovereign" ? 95000 : input.giftTier === "executive" ? 55000 : 32000;
  const discountRate = input.quantity >= 500 ? 0.25 : input.quantity >= 100 ? 0.2 : 0.15;
  const estimatedTotalMinor = Math.round(input.quantity * unitPriceMinor * (1 - discountRate));
  const id = `b2b-${crypto.randomUUID().slice(0, 8)}`;

  db.prepare(`
    INSERT INTO corporate_inquiries (
      id, company_name, contact_name, contact_email, contact_phone,
      quantity, gift_tier, estimated_total_minor, logo_url, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.companyName,
    input.contactName,
    input.contactEmail,
    input.contactPhone,
    input.quantity,
    input.giftTier,
    estimatedTotalMinor,
    input.logoUrl || null,
    input.notes || null
  );

  return { id, estimatedTotalMinor, discountPercent: Math.round(discountRate * 100) };
}

export function listCorporateInquiries() {
  const db = getDb();
  return db
    .prepare("SELECT * FROM corporate_inquiries ORDER BY created_at DESC LIMIT 50")
    .all()
    .map((r) => ({ ...r }));
}

export function createGiftSubscription(
  userId: string | null,
  input: {
    planCode: "monthly_oud_roses" | "weekly_hospitality" | "quarterly_vip";
    recipientName: string;
    recipientPhone: string;
    shippingCity: string;
  }
) {
  const db = getDb();
  const plans = {
    monthly_oud_roses: { title: "اشتراك الورد والعود الشهري", price: 69000 },
    weekly_hospitality: { title: "اشتراك الضيافة البلجيكية الأسبوعي", price: 42000 },
    quarterly_vip: { title: "اشتراك النخبة الموسمي (كل 3 أشهر)", price: 185000 },
  };
  const plan = plans[input.planCode];
  const id = `sub-${crypto.randomUUID().slice(0, 8)}`;

  db.prepare(`
    INSERT INTO gift_subscriptions (
      id, user_id, plan_code, plan_title_ar, price_minor, recipient_name, recipient_phone, shipping_city
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    input.planCode,
    plan.title,
    plan.price,
    input.recipientName,
    input.recipientPhone,
    input.shippingCity
  );

  return { id, planTitleAr: plan.title, priceMinor: plan.price };
}

export function listProductReviews() {
  const db = getDb();
  return db
    .prepare(`
      SELECT r.*, p.name_ar AS product_name_ar
      FROM product_reviews r
      JOIN products p ON p.id = r.product_id
      ORDER BY r.created_at DESC
      LIMIT 12
    `)
    .all()
    .map((r) => ({ ...r }));
}

export function createProductReview(
  authorName: string,
  input: { productId: string; rating: number; commentAr: string; photoUrl?: string }
) {
  const db = getDb();
  const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    "INSERT INTO product_reviews (id, product_id, author_name, rating, comment_ar, photo_url, is_verified) VALUES (?, ?, ?, ?, ?, ?, 1)"
  ).run(id, input.productId, authorName, input.rating, input.commentAr, input.photoUrl || null);
  return { id };
}

export function adminListAllUsers(): UserRecord[] {
  const db = getDb();
  return db
    .prepare(`
      SELECT
        u.id, u.full_name, u.email, u.phone, u.role,
        COALESCE(u.approval_status, 'approved') AS approval_status,
        COALESCE(u.loyalty_points, 0) AS loyalty_points,
        u.default_city, u.default_address,
        COALESCE(u.preferred_currency, 'SAR') AS preferred_currency,
        COALESCE(u.customer_tier, 'standard') AS customer_tier,
        u.admin_notes, u.created_at,
        (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders_count,
        (SELECT COALESCE(SUM(o.total_minor), 0) FROM orders o WHERE o.user_id = u.id AND o.status != 'cancelled') AS total_spent_minor,
        (SELECT COUNT(*) FROM customer_addresses ca WHERE ca.user_id = u.id) AS addresses_count,
        (SELECT COUNT(*) FROM customer_wishlist cw WHERE cw.user_id = u.id) AS wishlist_count
      FROM users u
      ORDER BY CASE WHEN approval_status = 'pending' THEN 0 ELSE 1 END ASC, u.created_at DESC
    `)
    .all()
    .map((r) => ({ ...r })) as unknown as UserRecord[];
}

export function adminUpdateUserApproval(
  userId: string,
  approvalStatus: "approved" | "pending" | "suspended",
  role?: "customer" | "courier" | "admin",
  extras?: {
    loyaltyPoints?: number;
    customerTier?: "standard" | "vip" | "royal";
    adminNotes?: string | null;
  }
) {
  const db = getDb();
  const target = db.prepare("SELECT full_name, email FROM users WHERE id = ?").get(userId) as
    | { full_name: string; email: string }
    | undefined;
  if (!target) throw new Error("المستخدم غير موجود");

  if (role) {
    db.prepare("UPDATE users SET approval_status = ?, role = ? WHERE id = ?").run(
      approvalStatus,
      role,
      userId
    );
  } else {
    db.prepare("UPDATE users SET approval_status = ? WHERE id = ?").run(approvalStatus, userId);
  }

  if (typeof extras?.loyaltyPoints === "number") {
    db.prepare("UPDATE users SET loyalty_points = ? WHERE id = ?").run(extras.loyaltyPoints, userId);
  }
  if (extras?.customerTier) {
    db.prepare("UPDATE users SET customer_tier = ? WHERE id = ?").run(extras.customerTier, userId);
  }
  if (extras?.adminNotes !== undefined) {
    db.prepare("UPDATE users SET admin_notes = ? WHERE id = ?").run(extras.adminNotes || null, userId);
  }

  db.prepare(
    "INSERT INTO notifications_log (id, order_id, audience, channel, recipient_target, message_ar, status) VALUES (?, NULL, 'admin', 'whatsapp', '777056495', ?, 'dispatched')"
  ).run(
    crypto.randomUUID(),
    `تحديث حالة حساب العميل (${target.full_name} - ${target.email}): ${
      approvalStatus === "approved" ? "تم التفعيل" : approvalStatus === "pending" ? "قيد المراجعة" : "تم الإيقاف"
    }`
  );
}

export function updateUserProfile(
  userId: string,
  input: {
    fullName: string;
    phone?: string | null;
    defaultCity?: string | null;
    defaultAddress?: string | null;
    preferredCurrency: "SAR" | "AED" | "USD";
  }
): UserRecord {
  const db = getDb();
  db.prepare(
    "UPDATE users SET full_name = ?, phone = ?, default_city = ?, default_address = ?, preferred_currency = ? WHERE id = ?"
  ).run(
    input.fullName.trim(),
    input.phone?.trim() || null,
    input.defaultCity?.trim() || null,
    input.defaultAddress?.trim() || null,
    input.preferredCurrency,
    userId
  );

  const row = db
    .prepare(
      "SELECT id, full_name, email, phone, role, COALESCE(approval_status, 'approved') AS approval_status, COALESCE(loyalty_points, 0) AS loyalty_points, default_city, default_address, COALESCE(preferred_currency, 'SAR') AS preferred_currency, COALESCE(customer_tier, 'standard') AS customer_tier, created_at FROM users WHERE id = ?"
    )
    .get(userId) as Record<string, unknown>;
  return { ...row } as unknown as UserRecord;
}

export function listCustomerAddresses(userId: string): CustomerAddressRecord[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC"
    )
    .all(userId)
    .map((r) => ({ ...r })) as unknown as CustomerAddressRecord[];
}

export function upsertCustomerAddress(
  userId: string,
  input: {
    id?: string;
    label: string;
    recipientName: string;
    recipientPhone: string;
    city: string;
    addressLine: string;
    deliveryLat?: number | null;
    deliveryLng?: number | null;
    isDefault: boolean;
  }
): CustomerAddressRecord {
  const db = getDb();
  if (input.isDefault) {
    db.prepare("UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?").run(userId);
  }
  const id = input.id && input.id.length > 3 ? input.id : `addr-${crypto.randomUUID().slice(0, 8)}`;
  const existing = db
    .prepare("SELECT id FROM customer_addresses WHERE id = ? AND user_id = ?")
    .get(id, userId);

  if (existing) {
    db.prepare(
      "UPDATE customer_addresses SET label = ?, recipient_name = ?, recipient_phone = ?, city = ?, address_line = ?, delivery_lat = ?, delivery_lng = ?, is_default = ? WHERE id = ? AND user_id = ?"
    ).run(
      input.label,
      input.recipientName,
      input.recipientPhone,
      input.city,
      input.addressLine,
      input.deliveryLat ?? null,
      input.deliveryLng ?? null,
      input.isDefault ? 1 : 0,
      id,
      userId
    );
  } else {
    db.prepare(
      "INSERT INTO customer_addresses (id, user_id, label, recipient_name, recipient_phone, city, address_line, delivery_lat, delivery_lng, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(
      id,
      userId,
      input.label,
      input.recipientName,
      input.recipientPhone,
      input.city,
      input.addressLine,
      input.deliveryLat ?? null,
      input.deliveryLng ?? null,
      input.isDefault ? 1 : 0
    );
  }
  const row = db.prepare("SELECT * FROM customer_addresses WHERE id = ?").get(id) as Record<string, unknown>;
  return { ...row } as unknown as CustomerAddressRecord;
}

export function deleteCustomerAddress(userId: string, addressId: string) {
  const db = getDb();
  db.prepare("DELETE FROM customer_addresses WHERE id = ? AND user_id = ?").run(addressId, userId);
}

export function listCustomerWishlist(userId: string): string[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT product_id FROM customer_wishlist WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as Array<{ product_id: string }>;
  return rows.map((r) => r.product_id);
}

export function toggleCustomerWishlist(userId: string, productId: string): { saved: boolean; wishlist: string[] } {
  const db = getDb();
  const exists = db
    .prepare("SELECT 1 FROM customer_wishlist WHERE user_id = ? AND product_id = ?")
    .get(userId, productId);
  if (exists) {
    db.prepare("DELETE FROM customer_wishlist WHERE user_id = ? AND product_id = ?").run(userId, productId);
    return { saved: false, wishlist: listCustomerWishlist(userId) };
  }
  db.prepare("INSERT OR IGNORE INTO customer_wishlist (user_id, product_id) VALUES (?, ?)").run(
    userId,
    productId
  );
  return { saved: true, wishlist: listCustomerWishlist(userId) };
}

export function adminToggleCouponActive(couponId: string, isActive: boolean) {
  const db = getDb();
  db.prepare("UPDATE coupons SET is_active = ? WHERE id = ?").run(isActive ? 1 : 0, couponId);
}
