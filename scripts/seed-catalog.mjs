#!/usr/bin/env node
import pg from "pg";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildCatalogSeed, validateCatalogSeed } from "./catalog-data.mjs";
import { buildPgPoolConfig } from "./pg-pool-config.mjs";

export async function seedCatalog(client, seed) {
  const errors = validateCatalogSeed(seed);
  if (errors.length > 0) {
    throw new Error(`Catalog seed validation failed:\n- ${errors.join("\n- ")}`);
  }

  try {
    await client.query("BEGIN");
    await client.query("UPDATE catalog_products SET is_published = FALSE");
    await client.query("UPDATE catalog_assets SET is_published = FALSE");
    await client.query("UPDATE catalog_reference_items SET is_published = FALSE");

    for (const product of seed.products) {
      await client.query(
        `INSERT INTO catalog_products (slug, sku, data, sort_order, is_published)
         VALUES ($1, $2, $3::jsonb, $4, TRUE)
         ON CONFLICT (slug) DO UPDATE SET
           sku = EXCLUDED.sku,
           data = EXCLUDED.data,
           sort_order = EXCLUDED.sort_order,
           is_published = TRUE,
           updated_at = now()`,
        [product.slug, product.sku, JSON.stringify(product.data), product.sortOrder],
      );
    }

    await client.query("DELETE FROM catalog_product_images");
    for (const asset of seed.assets) {
      await client.query(
        `INSERT INTO catalog_assets (object_key, mime_type, size_bytes, is_published)
         VALUES ($1, $2, $3, TRUE)
         ON CONFLICT (object_key) DO UPDATE SET
           mime_type = EXCLUDED.mime_type,
           size_bytes = EXCLUDED.size_bytes,
           is_published = TRUE,
           updated_at = now()`,
        [asset.objectKey, asset.mimeType, asset.sizeBytes],
      );
    }
    for (const image of seed.productImages) {
      await client.query(
        `INSERT INTO catalog_product_images (
           product_slug, object_key, sort_order, alt_text, is_primary
         )
         VALUES ($1, $2, $3, $4, $5)`,
        [image.productSlug, image.objectKey, image.sortOrder, image.altText, image.isPrimary],
      );
    }

    for (const reference of seed.references) {
      await client.query(
        `INSERT INTO catalog_reference_items (kind, id, data, sort_order, is_published)
         VALUES ($1, $2, $3::jsonb, $4, TRUE)
         ON CONFLICT (kind, id) DO UPDATE SET
           data = EXCLUDED.data,
           sort_order = EXCLUDED.sort_order,
           is_published = TRUE,
           updated_at = now()`,
        [reference.kind, reference.id, JSON.stringify(reference.data), reference.sortOrder],
      );
    }

    await client.query("COMMIT");
    return {
      products: seed.products.length,
      assets: seed.assets.length,
      productImages: seed.productImages.length,
      references: seed.references.length,
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("[catalog-seed] rollback failed:", rollbackError?.message || rollbackError);
    }
    throw error;
  }
}

async function main() {
  const seed = buildCatalogSeed();
  const errors = validateCatalogSeed(seed);
  if (errors.length > 0) {
    throw new Error(`Catalog seed validation failed:\n- ${errors.join("\n- ")}`);
  }

  if (process.argv.includes("--dry-run")) {
    console.log(
      `[catalog-seed] valid: ${seed.products.length} products, ` +
        `${seed.assets.length} image assets, ${seed.productImages.length} product-image links, ` +
        `${seed.references.length} reference items`,
    );
    return;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to seed the catalog.");
  }

  const pool = new pg.Pool(buildPgPoolConfig(databaseUrl, { max: 1 }));
  const client = await pool.connect();
  try {
    const result = await seedCatalog(client, seed);
    console.log(
      `[catalog-seed] seeded ${result.products} products, ${result.assets} assets, ` +
        `${result.productImages} image links, and ${result.references} reference items`,
    );
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error("[catalog-seed] failed:", error?.message || error);
    process.exitCode = 1;
  });
}
