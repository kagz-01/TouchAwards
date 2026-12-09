ALTER TABLE store_orders
  DROP CONSTRAINT IF EXISTS store_orders_fulfillment_status_check;

ALTER TABLE store_orders
  ADD CONSTRAINT store_orders_fulfillment_status_check
  CHECK (
    fulfillment_status IN (
      'awaiting_payment',
      'proof',
      'change',
      'approved',
      'production',
      'check',
      'out',
      'delivered',
      'cancelled',
      'refunded'
    )
  );

CREATE TABLE IF NOT EXISTS store_telemetry_events (
  id BIGSERIAL PRIMARY KEY,
  session_id TEXT NOT NULL CHECK (char_length(session_id) BETWEEN 6 AND 80),
  event_type TEXT NOT NULL
    CHECK (event_type IN ('page_view', 'product_view', 'cart_add', 'checkout_start', 'whatsapp_click')),
  path TEXT NOT NULL DEFAULT '/',
  product_slug TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT 'unknown',
  city TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  meta JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(meta) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_telemetry_recent_idx
  ON store_telemetry_events (created_at DESC);

CREATE INDEX IF NOT EXISTS store_telemetry_type_idx
  ON store_telemetry_events (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS store_telemetry_session_idx
  ON store_telemetry_events (session_id, created_at DESC);

ALTER TABLE store_telemetry_events ENABLE ROW LEVEL SECURITY;
