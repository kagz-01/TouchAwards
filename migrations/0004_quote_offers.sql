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

ALTER TABLE store_quote_offers ENABLE ROW LEVEL SECURITY;
