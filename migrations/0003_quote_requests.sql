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

ALTER TABLE store_quote_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_quote_events ENABLE ROW LEVEL SECURITY;
