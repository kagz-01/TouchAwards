import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("quote request migration is idempotent and constrains inbox states", async () => {
  const db = new PGlite();
  const migration = await readFile(
    new URL("../migrations/0003_quote_requests.sql", import.meta.url),
    "utf8",
  );
  try {
    await db.exec(await readFile(new URL("../migrations/schema.sql", import.meta.url), "utf8"));
    await db.exec(migration);
    await db.exec(migration);
    await db.query(
      `INSERT INTO store_quote_requests (id, name, phone)
       VALUES ('QT-test-request', 'Example', '+254700000000')`,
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
    const result = await db.query(
      "SELECT count(*)::int AS total FROM store_quote_requests",
    );
    assert.equal(result.rows[0].total, 1);
  } finally {
    await db.close();
  }
});
