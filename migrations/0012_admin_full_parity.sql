-- TouchAwards Admin Full Parity Migration
-- Adds pre-dispatch QC proof photo & Paystack refund tracking on orders,
-- quote assignee/internal notes, review soft-archive flag, and Customer CRM notes/labels.

ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS pre_dispatch_photo_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS refund_status TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS refund_message TEXT NOT NULL DEFAULT '';

ALTER TABLE store_quote_requests
  ADD COLUMN IF NOT EXISTS assignee TEXT NOT NULL DEFAULT ''
    CHECK (char_length(assignee) <= 120),
  ADD COLUMN IF NOT EXISTS internal_notes TEXT NOT NULL DEFAULT ''
    CHECK (char_length(internal_notes) <= 2000);

ALTER TABLE store_customer_reviews
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS store_customer_notes (
  customer_key TEXT PRIMARY KEY,
  admin_label TEXT NOT NULL DEFAULT '' CHECK (char_length(admin_label) <= 60),
  admin_notes TEXT NOT NULL DEFAULT '' CHECK (char_length(admin_notes) <= 2000),
  updated_by TEXT NOT NULL DEFAULT 'desk-admin' CHECK (char_length(updated_by) BETWEEN 1 AND 254),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE store_customer_notes ENABLE ROW LEVEL SECURITY;
