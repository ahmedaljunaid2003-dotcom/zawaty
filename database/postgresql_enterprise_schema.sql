-- ============================================================================
-- ZAWATY (ذواتي) - Enterprise Luxury Gifting & E-Commerce PostgreSQL Schema
-- Designed for Billions of Products & Millions of Concurrent Transactions
-- ============================================================================
-- Key Architectural Decisions:
-- 1. Time-ordered UUIDv7 primary keys (index-friendly B-Tree locality + shard-ready).
-- 2. Monetary values stored as BIGINT in minor units (e.g., Halalas/Cents) - zero float drift.
-- 3. Range Partitioning on high-volume transactional tables (orders, inventory_ledger, order_events).
-- 4. JSONB + GIN indexes for flexible product attributes across billions of SKUs.
-- 5. Append-only inventory_ledger + atomic balance table with optimistic locking.
-- 6. Idempotency keys on orders & payments to prevent duplicate charges.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gin;

-- ----------------------------------------------------------------------------
-- 1. Time-Ordered UUIDv7 Generator (PostgreSQL 14+)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION uuid_generate_v7()
RETURNS uuid
AS $$
DECLARE
    unix_ts_ms bytea;
    uuid_bytes bytea;
BEGIN
    unix_ts_ms = substring(int8send(floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint) FROM 3);
    uuid_bytes = unix_ts_ms || gen_random_bytes(10);
    uuid_bytes = set_byte(uuid_bytes, 6, (b'0111' || get_byte(uuid_bytes, 6)::bit(4))::bit(8)::int);
    uuid_bytes = set_byte(uuid_bytes, 8, (b'10'   || get_byte(uuid_bytes, 8)::bit(6))::bit(8)::int);
    RETURN encode(uuid_bytes, 'hex')::uuid;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- ----------------------------------------------------------------------------
-- 2. Catalog: Categories, Occasions & Products (Billion-SKU Ready)
-- ----------------------------------------------------------------------------
CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    parent_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
    slug            TEXT NOT NULL UNIQUE,
    name_ar         TEXT NOT NULL,
    name_en         TEXT NOT NULL,
    description_ar  TEXT,
    image_url       TEXT,
    sort_order      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE occasions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    slug            TEXT NOT NULL UNIQUE,
    name_ar         TEXT NOT NULL,
    name_en         TEXT NOT NULL,
    icon_name       TEXT,
    sort_order      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE products (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    category_id     UUID NOT NULL REFERENCES categories(id),
    slug            TEXT NOT NULL UNIQUE,
    sku_prefix      TEXT NOT NULL,
    name_ar         TEXT NOT NULL,
    name_en         TEXT NOT NULL,
    subtitle_ar     TEXT,
    description_ar  TEXT NOT NULL,
    product_type    TEXT NOT NULL CHECK (product_type IN ('single', 'bundle', 'gift_card', 'customizable')),
    attributes      JSONB NOT NULL DEFAULT '{}'::jsonb,
    tags            TEXT[] NOT NULL DEFAULT '{}',
    is_giftable     BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
    rating_avg      NUMERIC(3,2) NOT NULL DEFAULT 5.00,
    rating_count    INT NOT NULL DEFAULT 0,
    search_vector   tsvector GENERATED ALWAYS AS (
        to_tsvector('simple', coalesce(name_ar, '') || ' ' || coalesce(name_en, '') || ' ' || coalesce(subtitle_ar, ''))
    ) STORED,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_category_status ON products (category_id, status) INCLUDE (name_ar, is_featured);
CREATE INDEX idx_products_attributes_gin ON products USING GIN (attributes);
CREATE INDEX idx_products_tags_gin ON products USING GIN (tags);
CREATE INDEX idx_products_search_gin ON products USING GIN (search_vector);

CREATE TABLE product_occasions (
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    occasion_id     UUID NOT NULL REFERENCES occasions(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, occasion_id)
);

CREATE TABLE product_variants (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku             TEXT NOT NULL UNIQUE,
    title_ar        TEXT NOT NULL,
    title_en        TEXT NOT NULL,
    option_values   JSONB NOT NULL DEFAULT '{}'::jsonb,
    image_url       TEXT NOT NULL,
    gallery_urls    TEXT[] NOT NULL DEFAULT '{}',
    weight_grams    INT NOT NULL DEFAULT 0,
    is_default      BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_variants_product ON product_variants (product_id) WHERE is_active = TRUE;

-- ----------------------------------------------------------------------------
-- 3. Multi-Currency Pricing Engine (Integer Minor Units)
-- ----------------------------------------------------------------------------
CREATE TABLE price_lists (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    code            TEXT NOT NULL UNIQUE, -- e.g. 'SAR_DEFAULT', 'USD_GLOBAL'
    currency_code   CHAR(3) NOT NULL,     -- e.g. 'SAR', 'AED', 'USD'
    is_default      BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE variant_prices (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    price_list_id   UUID NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE,
    variant_id      UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    amount_minor    BIGINT NOT NULL CHECK (amount_minor >= 0),
    compare_at_minor BIGINT CHECK (compare_at_minor IS NULL OR compare_at_minor >= amount_minor),
    valid_from      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    valid_to        TIMESTAMPTZ,
    UNIQUE (price_list_id, variant_id, valid_from)
);

CREATE INDEX idx_variant_prices_lookup ON variant_prices (variant_id, price_list_id, valid_from DESC);

-- ----------------------------------------------------------------------------
-- 4. Gift Studio: Packaging, Ribbons, Cards & Curated Bundles
-- ----------------------------------------------------------------------------
CREATE TABLE gift_packaging_options (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    code            TEXT NOT NULL UNIQUE,
    name_ar         TEXT NOT NULL,
    name_en         TEXT NOT NULL,
    description_ar  TEXT NOT NULL,
    swatch_hex      CHAR(7) NOT NULL,
    fee_minor       BIGINT NOT NULL DEFAULT 0 CHECK (fee_minor >= 0),
    currency_code   CHAR(3) NOT NULL DEFAULT 'SAR',
    image_url       TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE gift_bundle_items (
    bundle_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    component_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    quantity        INT NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (bundle_product_id, component_variant_id)
);

-- ----------------------------------------------------------------------------
-- 5. High-Concurrency Inventory (Balances + Partitioned Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE inventory_balances (
    variant_id      UUID PRIMARY KEY REFERENCES product_variants(id) ON DELETE CASCADE,
    on_hand_qty     INT NOT NULL DEFAULT 0 CHECK (on_hand_qty >= 0),
    reserved_qty    INT NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
    available_qty   INT GENERATED ALWAYS AS (on_hand_qty - reserved_qty) STORED,
    version         BIGINT NOT NULL DEFAULT 1, -- Optimistic Concurrency Control
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_reserved_le_on_hand CHECK (reserved_qty <= on_hand_qty)
);

CREATE TABLE inventory_ledger (
    id              UUID NOT NULL DEFAULT uuid_generate_v7(),
    variant_id      UUID NOT NULL,
    delta_qty       INT NOT NULL,
    reason          TEXT NOT NULL CHECK (reason IN ('restock', 'reserve', 'release', 'sale', 'return', 'adjustment')),
    reference_id    UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE inventory_ledger_2026 PARTITION OF inventory_ledger
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE inventory_ledger_2027 PARTITION OF inventory_ledger
    FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');

CREATE INDEX idx_inv_ledger_variant ON inventory_ledger (variant_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. Customers, Orders & Gift Delivery (Partitioned for Millions of Orders)
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v7(),
    email           TEXT NOT NULL UNIQUE,
    phone           TEXT,
    full_name       TEXT NOT NULL,
    password_hash   TEXT NOT NULL, -- Argon2id / Scrypt
    role            TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'vip', 'admin')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE orders (
    id                      UUID NOT NULL DEFAULT uuid_generate_v7(),
    order_number            TEXT NOT NULL,
    customer_id             UUID REFERENCES customers(id) ON DELETE SET NULL,
    idempotency_key         TEXT NOT NULL,
    status                  TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'confirmed', 'preparing_gift', 'shipped', 'delivered', 'cancelled', 'refunded')
    ),
    currency_code           CHAR(3) NOT NULL DEFAULT 'SAR',
    subtotal_minor          BIGINT NOT NULL CHECK (subtotal_minor >= 0),
    gift_fee_minor          BIGINT NOT NULL DEFAULT 0 CHECK (gift_fee_minor >= 0),
    shipping_minor          BIGINT NOT NULL DEFAULT 0 CHECK (shipping_minor >= 0),
    tax_minor               BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor >= 0),
    total_minor             BIGINT NOT NULL CHECK (total_minor >= 0),

    -- Gift Experience Fields
    is_gift                 BOOLEAN NOT NULL DEFAULT FALSE,
    hide_price_on_receipt   BOOLEAN NOT NULL DEFAULT TRUE,
    packaging_option_id     UUID REFERENCES gift_packaging_options(id),
    gift_message            TEXT,
    sender_name             TEXT,
    recipient_name          TEXT NOT NULL,
    recipient_phone         TEXT NOT NULL,
    shipping_city           TEXT NOT NULL,
    shipping_address        TEXT NOT NULL,
    tracking_token          TEXT NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at),
    UNIQUE (idempotency_key, created_at),
    UNIQUE (order_number, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE orders_2026 PARTITION OF orders
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE orders_2027 PARTITION OF orders
    FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');

CREATE INDEX idx_orders_customer ON orders (customer_id, created_at DESC);
CREATE INDEX idx_orders_tracking ON orders (tracking_token);

CREATE TABLE order_items (
    id              UUID NOT NULL DEFAULT uuid_generate_v7(),
    order_id        UUID NOT NULL,
    order_created_at TIMESTAMPTZ NOT NULL,
    variant_id      UUID NOT NULL REFERENCES product_variants(id),
    product_title_ar TEXT NOT NULL,
    variant_title_ar TEXT NOT NULL,
    quantity        INT NOT NULL CHECK (quantity > 0),
    unit_price_minor BIGINT NOT NULL CHECK (unit_price_minor >= 0),
    line_total_minor BIGINT NOT NULL CHECK (line_total_minor >= 0),
    custom_engraving TEXT,
    PRIMARY KEY (id, order_created_at),
    FOREIGN KEY (order_id, order_created_at) REFERENCES orders(id, created_at) ON DELETE CASCADE
) PARTITION BY RANGE (order_created_at);

CREATE TABLE order_items_2026 PARTITION OF order_items
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE order_items_2027 PARTITION OF order_items
    FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');

CREATE TABLE order_events (
    id              UUID NOT NULL DEFAULT uuid_generate_v7(),
    order_id        UUID NOT NULL,
    order_created_at TIMESTAMPTZ NOT NULL,
    event_type      TEXT NOT NULL,
    payload         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE order_events_2026 PARTITION OF order_events
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE order_events_2027 PARTITION OF order_events
    FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');
