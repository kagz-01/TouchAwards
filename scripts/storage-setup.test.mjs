import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("the shared schema creates catalog tables and Supabase buckets idempotently", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE SCHEMA storage;
      CREATE TABLE storage.buckets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        public BOOLEAN NOT NULL,
        file_size_limit BIGINT,
        allowed_mime_types TEXT[]
      );
    `);
    const setup = await readFile(new URL("../migrations/schema.sql", import.meta.url), "utf8");

    await db.exec(setup);
    await db.exec(setup);

    const result = await db.query("SELECT id, public FROM storage.buckets ORDER BY id");
    assert.deepEqual(result.rows, [
      { id: "catalog-images", public: true },
      { id: "customer-artwork", public: false },
      { id: "order-proofs", public: false },
    ]);
    const tables = await db.query(
      "SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'catalog_%'",
    );
    assert.equal(tables.rows[0].total, 4);
  } finally {
    await db.close();
  }
});
