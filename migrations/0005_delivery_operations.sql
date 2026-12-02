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
