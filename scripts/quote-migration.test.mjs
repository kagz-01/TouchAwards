import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("quote and delivery migrations are idempotent and constrain operational records", async () => {
  const db = new PGlite();
  const paymentsMigration = await readFile(
    new URL("../migrations/0002_payments.sql", import.meta.url),
    "utf8",
  );
  const migration = await readFile(
    new URL("../migrations/0003_quote_requests.sql", import.meta.url),
    "utf8",
  );
  const offersMigration = await readFile(
    new URL("../migrations/0004_quote_offers.sql", import.meta.url),
    "utf8",
  );
  const deliveryMigration = await readFile(
    new URL("../migrations/0005_delivery_operations.sql", import.meta.url),
    "utf8",
  );
  const checkoutDeliveryMigration = await readFile(
    new URL("../migrations/0006_checkout_delivery_slots.sql", import.meta.url),
    "utf8",
  );
  try {
    await db.exec(paymentsMigration);
    await db.exec(migration);
    await db.exec(offersMigration);
    await db.exec(deliveryMigration);
    await db.exec(checkoutDeliveryMigration);
    await db.exec(paymentsMigration);
    await db.exec(migration);
    await db.exec(offersMigration);
    await db.exec(deliveryMigration);
    await db.exec(checkoutDeliveryMigration);
    await db.exec(await readFile(new URL("../migrations/schema.sql", import.meta.url), "utf8"));
    await assert.rejects(
      db.query(
        `INSERT INTO store_delivery_slots (
           id, name, start_hour, end_hour, places
         ) VALUES ('invalid-place', 'Invalid', 9, 12, ARRAY['pickup']::text[])`,
      ),
      /check constraint/i,
    );
    await db.query(
      `INSERT INTO store_quote_requests (id, name, phone)
       VALUES ('QT-test-request', 'Example', '+254700000000')`,
    );
    await db.query(
      `INSERT INTO store_quote_offers (id, quote_id, total_kes, created_by)
       VALUES ('QO-test-offer', 'QT-test-request', 25000, 'admin@example.test')`,
    );
    await assert.rejects(
      db.query(
        `INSERT INTO store_quote_offers (id, quote_id, total_kes, created_by)
         VALUES ('QO-invalid-total', 'QT-test-request', 0, 'admin@example.test')`,
      ),
      /check constraint/i,
    );
    await assert.rejects(
      db.query(
        `INSERT INTO store_quote_offers (id, quote_id, total_kes, created_by)
         VALUES ('QO-missing-quote', 'QT-missing-request', 25000, 'admin@example.test')`,
      ),
      /foreign key/i,
    );
    await assert.rejects(
      db.query(
        `INSERT INTO store_quote_requests (id, name, phone, status)
         VALUES ('QT-invalid-state', 'Example', '+254700000001', 'approved')`,
      ),
      /check constraint/i,
    );
    await assert.rejects(
      db.query(
        `INSERT INTO store_quote_events (quote_id, event_type, actor)
         VALUES ('missing-quote', 'request_received', 'customer')`,
      ),
      /foreign key/i,
    );
    const result = await db.query("SELECT count(*)::int AS total FROM store_quote_requests");
    assert.equal(result.rows[0].total, 1);
  } finally {
    await db.close();
  }
});
