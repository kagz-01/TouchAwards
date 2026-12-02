ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS delivery_slot_id TEXT
    REFERENCES store_delivery_slots(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS delivery_slot_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS delivery_fee_kes INTEGER NOT NULL DEFAULT 0
    CHECK (delivery_fee_kes >= 0);
