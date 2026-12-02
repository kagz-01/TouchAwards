CREATE TABLE IF NOT EXISTS store_site_content (
  content_key TEXT PRIMARY KEY CHECK (content_key = 'storefront'),
  draft_data JSONB NOT NULL CHECK (jsonb_typeof(draft_data) = 'object'),
  published_data JSONB NOT NULL CHECK (jsonb_typeof(published_data) = 'object'),
  updated_by TEXT NOT NULL CHECK (char_length(updated_by) BETWEEN 1 AND 254),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_by TEXT NOT NULL CHECK (char_length(published_by) BETWEEN 1 AND 254),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_site_content_revisions (
  id BIGSERIAL PRIMARY KEY,
  content_key TEXT NOT NULL REFERENCES store_site_content(content_key) ON DELETE RESTRICT,
  revision_type TEXT NOT NULL CHECK (revision_type IN ('draft_saved', 'published')),
  content_data JSONB NOT NULL CHECK (jsonb_typeof(content_data) = 'object'),
  actor_email TEXT NOT NULL CHECK (char_length(actor_email) BETWEEN 1 AND 254),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_site_content_revisions_recent_idx
  ON store_site_content_revisions (content_key, created_at DESC);

ALTER TABLE store_site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_site_content_revisions ENABLE ROW LEVEL SECURITY;
