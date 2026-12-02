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
