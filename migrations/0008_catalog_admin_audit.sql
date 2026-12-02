CREATE TABLE IF NOT EXISTS catalog_admin_events (
  id BIGSERIAL PRIMARY KEY,
  product_slug TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('created', 'updated', 'published', 'archived')),
  actor_email TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS catalog_admin_events_product_idx
  ON catalog_admin_events (product_slug, created_at DESC);

ALTER TABLE catalog_admin_events ENABLE ROW LEVEL SECURITY;
