CREATE TABLE IF NOT EXISTS store_customer_reviews (
  id TEXT PRIMARY KEY,
  product_slug TEXT NOT NULL CHECK (char_length(product_slug) BETWEEN 1 AND 120),
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
  reviewer_phone TEXT NOT NULL CHECK (char_length(reviewer_phone) BETWEEN 7 AND 32),
  reviewer_phone_digits TEXT NOT NULL
    CHECK (reviewer_phone_digits ~ '^[0-9]{7,20}$'),
  reviewer_email TEXT NOT NULL DEFAULT '' CHECK (char_length(reviewer_email) <= 254),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 20 AND 2000),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_customer_reviews_public_idx
  ON store_customer_reviews (product_slug, created_at DESC)
  WHERE status = 'approved';
CREATE INDEX IF NOT EXISTS store_customer_reviews_admin_idx
  ON store_customer_reviews (status, created_at DESC);
CREATE INDEX IF NOT EXISTS store_customer_reviews_rate_limit_idx
  ON store_customer_reviews (reviewer_phone_digits, created_at DESC);
CREATE INDEX IF NOT EXISTS store_customer_reviews_email_idx
  ON store_customer_reviews (lower(reviewer_email), created_at DESC);

CREATE TABLE IF NOT EXISTS store_customer_review_moderation_events (
  id BIGSERIAL PRIMARY KEY,
  review_id TEXT NOT NULL
    REFERENCES store_customer_reviews(id) ON DELETE RESTRICT,
  admin_email TEXT NOT NULL CHECK (char_length(admin_email) BETWEEN 1 AND 254),
  from_status TEXT NOT NULL CHECK (from_status IN ('pending', 'approved', 'rejected')),
  to_status TEXT NOT NULL CHECK (to_status IN ('pending', 'approved', 'rejected')),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (from_status <> to_status)
);

CREATE INDEX IF NOT EXISTS store_customer_review_moderation_events_review_idx
  ON store_customer_review_moderation_events (review_id, created_at DESC);

CREATE OR REPLACE FUNCTION prevent_customer_review_moderation_event_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Customer review moderation events are append-only';
END;
$$;

DROP TRIGGER IF EXISTS store_customer_review_moderation_events_append_only
  ON store_customer_review_moderation_events;

CREATE TRIGGER store_customer_review_moderation_events_append_only
  BEFORE UPDATE OR DELETE ON store_customer_review_moderation_events
  FOR EACH ROW EXECUTE FUNCTION prevent_customer_review_moderation_event_mutation();

DROP TRIGGER IF EXISTS store_customer_review_moderation_events_no_truncate
  ON store_customer_review_moderation_events;

CREATE TRIGGER store_customer_review_moderation_events_no_truncate
  BEFORE TRUNCATE ON store_customer_review_moderation_events
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_customer_review_moderation_event_mutation();

ALTER TABLE store_customer_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_customer_review_moderation_events ENABLE ROW LEVEL SECURITY;
