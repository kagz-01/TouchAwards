CREATE TABLE IF NOT EXISTS catalog_products (
  slug TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  sort_order INTEGER NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (data ? 'slug' AND data->>'slug' = slug),
  CHECK (data ? 'sku' AND data->>'sku' = sku)
);

CREATE INDEX IF NOT EXISTS catalog_products_public_order_idx
  ON catalog_products (sort_order, slug)
  WHERE is_published;

CREATE TABLE IF NOT EXISTS catalog_assets (
  object_key TEXT PRIMARY KEY CHECK (object_key !~ '^/'),
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS catalog_product_images (
  product_slug TEXT NOT NULL REFERENCES catalog_products(slug) ON DELETE CASCADE,
  object_key TEXT NOT NULL REFERENCES catalog_assets(object_key),
  sort_order INTEGER NOT NULL,
  alt_text TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (product_slug, object_key),
  UNIQUE (product_slug, sort_order)
);

CREATE UNIQUE INDEX IF NOT EXISTS catalog_product_images_one_primary_idx
  ON catalog_product_images (product_slug)
  WHERE is_primary;

CREATE TABLE IF NOT EXISTS catalog_reference_items (
  kind TEXT NOT NULL CHECK (
    kind IN ('occasion', 'type', 'material', 'size', 'addon', 'pack')
  ),
  id TEXT NOT NULL,
  data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  sort_order INTEGER NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, id)
);

CREATE INDEX IF NOT EXISTS catalog_reference_items_public_order_idx
  ON catalog_reference_items (kind, sort_order, id)
  WHERE is_published;

ALTER TABLE catalog_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_reference_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS catalog_products_public_read ON catalog_products;
CREATE POLICY catalog_products_public_read
  ON catalog_products FOR SELECT
  USING (is_published);

DROP POLICY IF EXISTS catalog_assets_public_read ON catalog_assets;
CREATE POLICY catalog_assets_public_read
  ON catalog_assets FOR SELECT
  USING (is_published);

DROP POLICY IF EXISTS catalog_product_images_public_read ON catalog_product_images;
CREATE POLICY catalog_product_images_public_read
  ON catalog_product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM catalog_products
      WHERE catalog_products.slug = catalog_product_images.product_slug
        AND catalog_products.is_published
    )
  );

DROP POLICY IF EXISTS catalog_reference_items_public_read ON catalog_reference_items;
CREATE POLICY catalog_reference_items_public_read
  ON catalog_reference_items FOR SELECT
  USING (is_published);

DO $storage$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (
      id,
      name,
      public,
      file_size_limit,
      allowed_mime_types
    )
    VALUES
      (
        'catalog-images',
        'catalog-images',
        TRUE,
        10485760,
        ARRAY['image/webp', 'image/jpeg', 'image/png']::text[]
      ),
      (
        'customer-artwork',
        'customer-artwork',
        FALSE,
        15728640,
        ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']::text[]
      ),
      (
        'order-proofs',
        'order-proofs',
        FALSE,
        15728640,
        ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']::text[]
      )
    ON CONFLICT (id) DO NOTHING;
  END IF;
END
$storage$;

CREATE TABLE IF NOT EXISTS store_orders (
  id TEXT PRIMARY KEY,
  payment_reference TEXT NOT NULL UNIQUE,
  contact JSONB NOT NULL CHECK (jsonb_typeof(contact) = 'object'),
  lines JSONB NOT NULL CHECK (jsonb_typeof(lines) = 'array'),
  subtotal_kes INTEGER NOT NULL CHECK (subtotal_kes >= 0),
  discount_kes INTEGER NOT NULL DEFAULT 0 CHECK (discount_kes >= 0),
  total_kes INTEGER NOT NULL CHECK (total_kes >= 0),
  amount_due_kes INTEGER NOT NULL CHECK (amount_due_kes > 0),
  amount_paid_kes INTEGER NOT NULL DEFAULT 0 CHECK (amount_paid_kes >= 0),
  currency TEXT NOT NULL DEFAULT 'KES' CHECK (currency = 'KES'),
  payment_status TEXT NOT NULL DEFAULT 'initializing'
    CHECK (payment_status IN ('initializing', 'pending', 'success', 'failed')),
  fulfillment_status TEXT NOT NULL DEFAULT 'awaiting_payment'
    CHECK (fulfillment_status IN ('awaiting_payment', 'proof', 'change', 'approved', 'production', 'check', 'out', 'delivered')),
  proof_note TEXT NOT NULL DEFAULT '',
  discount_code TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS store_orders_recent_idx ON store_orders (created_at DESC);
CREATE INDEX IF NOT EXISTS store_orders_payment_status_idx ON store_orders (payment_status, created_at DESC);

CREATE TABLE IF NOT EXISTS store_payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES store_orders(id),
  provider TEXT NOT NULL DEFAULT 'paystack' CHECK (provider = 'paystack'),
  reference TEXT NOT NULL UNIQUE,
  provider_transaction_id TEXT,
  amount_kes INTEGER NOT NULL CHECK (amount_kes > 0),
  currency TEXT NOT NULL DEFAULT 'KES' CHECK (currency = 'KES'),
  status TEXT NOT NULL DEFAULT 'initializing'
    CHECK (status IN ('initializing', 'pending', 'success', 'failed')),
  channel TEXT,
  provider_status TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_payments_order_idx ON store_payments (order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS store_order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES store_orders(id),
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('customer', 'paystack', 'admin', 'system')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  source_event_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_order_events_order_idx ON store_order_events (order_id, created_at);

CREATE TABLE IF NOT EXISTS store_payment_notifications (
  id BIGSERIAL PRIMARY KEY,
  payment_id TEXT NOT NULL REFERENCES store_payments(id),
  recipient TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'needs_configuration')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ,
  UNIQUE (payment_id, recipient)
);

ALTER TABLE store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_payment_notifications ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS store_quote_requests (
  id TEXT PRIMARY KEY,
  organisation TEXT NOT NULL DEFAULT '' CHECK (char_length(organisation) <= 120),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  phone TEXT NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 32),
  email TEXT NOT NULL DEFAULT '' CHECK (char_length(email) <= 254),
  quantity TEXT NOT NULL DEFAULT '' CHECK (char_length(quantity) <= 40),
  event_date TEXT NOT NULL DEFAULT '' CHECK (char_length(event_date) <= 10),
  budget TEXT NOT NULL DEFAULT '' CHECK (char_length(budget) <= 160),
  interest TEXT NOT NULL DEFAULT '' CHECK (char_length(interest) <= 2000),
  message TEXT NOT NULL DEFAULT '' CHECK (char_length(message) <= 3000),
  context TEXT NOT NULL DEFAULT '' CHECK (char_length(context) <= 8000),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'quoted', 'won', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_quote_requests_status_idx
  ON store_quote_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS store_quote_requests_phone_idx
  ON store_quote_requests (phone, created_at DESC);
CREATE INDEX IF NOT EXISTS store_quote_requests_email_idx
  ON store_quote_requests (lower(email), created_at DESC);

CREATE TABLE IF NOT EXISTS store_quote_events (
  id BIGSERIAL PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES store_quote_requests(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('customer', 'admin', 'system')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_quote_events_quote_idx
  ON store_quote_events (quote_id, created_at);

CREATE TABLE IF NOT EXISTS store_quote_offers (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES store_quote_requests(id) ON DELETE RESTRICT,
  total_kes INTEGER NOT NULL CHECK (total_kes > 0),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  valid_until DATE,
  created_by TEXT NOT NULL CHECK (char_length(created_by) BETWEEN 1 AND 254),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_quote_offers_quote_idx
  ON store_quote_offers (quote_id, created_at DESC, id DESC);

ALTER TABLE store_quote_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_quote_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_quote_offers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS store_delivery_riders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  phone TEXT NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 32),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_delivery_slots (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  start_hour SMALLINT NOT NULL CHECK (start_hour BETWEEN 0 AND 23),
  end_hour SMALLINT NOT NULL CHECK (end_hour BETWEEN 1 AND 24),
  extra_fee_kes INTEGER NOT NULL DEFAULT 0 CHECK (extra_fee_kes >= 0),
  places TEXT[] NOT NULL DEFAULT ARRAY['nairobi', 'upcountry']::text[]
    CHECK (cardinality(places) > 0 AND places <@ ARRAY['nairobi', 'upcountry']::text[]),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_hour > start_hour)
);

ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS delivery_slot_id TEXT
    REFERENCES store_delivery_slots(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS delivery_slot_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS delivery_fee_kes INTEGER NOT NULL DEFAULT 0
    CHECK (delivery_fee_kes >= 0);

CREATE TABLE IF NOT EXISTS store_delivery_assignments (
  order_id TEXT PRIMARY KEY REFERENCES store_orders(id) ON DELETE RESTRICT,
  rider_id TEXT NOT NULL REFERENCES store_delivery_riders(id) ON DELETE RESTRICT,
  slot_id TEXT NOT NULL REFERENCES store_delivery_slots(id) ON DELETE RESTRICT,
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  updated_by TEXT NOT NULL CHECK (char_length(updated_by) BETWEEN 1 AND 254),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_delivery_events (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES store_orders(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('admin', 'system')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_delivery_events_order_idx
  ON store_delivery_events (order_id, created_at DESC);

ALTER TABLE store_delivery_riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_delivery_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_delivery_events ENABLE ROW LEVEL SECURITY;
