import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { buildCatalogSeed } from "./catalog-data.mjs";
import { seedCatalog } from "./seed-catalog.mjs";

async function openCatalogDatabase() {
  const db = new PGlite();
  await db.exec(await readFile(new URL("../migrations/schema.sql", import.meta.url), "utf8"));
  const client = {
    query: (text, params) => db.query(text, params),
  };
  return { db, client };
}

test("seeds the catalog idempotently into PostgreSQL", async () => {
  const { db, client } = await openCatalogDatabase();
  try {
    const seed = buildCatalogSeed();
    await seedCatalog(client, seed);
    await seedCatalog(client, seed);

    const products = await db.query(
      "SELECT count(*)::int AS total FROM catalog_products WHERE is_published",
    );
    const images = await db.query("SELECT count(*)::int AS total FROM catalog_product_images");
    const assets = await db.query(
      "SELECT count(*)::int AS total FROM catalog_assets WHERE is_published",
    );
    assert.equal(products.rows[0].total, seed.products.length);
    assert.equal(images.rows[0].total, seed.productImages.length);
    assert.equal(assets.rows[0].total, seed.assets.length);
  } finally {
    await db.close();
  }
});

test("seed retires removed source products instead of deleting records", async () => {
  const { db, client } = await openCatalogDatabase();
  try {
    const seed = buildCatalogSeed();
    await seedCatalog(client, seed);
    await seedCatalog(client, {
      ...seed,
      products: seed.products.slice(0, 1),
      productImages: seed.productImages.filter(
        (image) => image.productSlug === seed.products[0].slug,
      ),
    });

    const result = await db.query(
      `SELECT
         count(*)::int AS total,
         count(*) FILTER (WHERE is_published)::int AS published
       FROM catalog_products`,
    );
    assert.equal(result.rows[0].total, seed.products.length);
    assert.equal(result.rows[0].published, 1);
  } finally {
    await db.close();
  }
});
