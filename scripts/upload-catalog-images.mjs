#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildCatalogSeed, validateCatalogSeed } from "./catalog-data.mjs";

const BUCKET = "catalog-images";

function storageObjectUrl(baseUrl, objectKey) {
  const encodedKey = objectKey.split("/").map(encodeURIComponent).join("/");
  return new URL(`/storage/v1/object/${BUCKET}/${encodedKey}`, baseUrl);
}

async function main() {
  const seed = buildCatalogSeed();
  const errors = validateCatalogSeed(seed);
  if (errors.length > 0) {
    throw new Error(`Catalog asset validation failed:\n- ${errors.join("\n- ")}`);
  }

  if (process.argv.includes("--dry-run")) {
    console.log(`[catalog-images] valid: ${seed.assets.length} image assets ready for ${BUCKET}`);
    return;
  }

  const rawUrl = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!rawUrl || !secretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are required.");
  }

  const baseUrl = new URL(rawUrl);
  if (
    baseUrl.protocol !== "https:" &&
    baseUrl.hostname !== "localhost" &&
    baseUrl.hostname !== "127.0.0.1"
  ) {
    throw new Error("SUPABASE_URL must use HTTPS.");
  }
  if (baseUrl.username || baseUrl.password) {
    throw new Error("SUPABASE_URL must not contain credentials.");
  }

  for (const asset of seed.assets) {
    const filePath = resolve(process.cwd(), "public", asset.objectKey);
    const body = await readFile(filePath);
    const response = await fetch(storageObjectUrl(baseUrl, asset.objectKey), {
      method: "POST",
      headers: {
        authorization: `Bearer ${secretKey}`,
        apikey: secretKey,
        "content-type": asset.mimeType,
        "x-upsert": "true",
      },
      body,
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      throw new Error(`Upload failed for ${asset.objectKey} (HTTP ${response.status}): ${detail}`);
    }
    console.log(`[catalog-images] uploaded ${asset.objectKey}`);
  }

  console.log(`[catalog-images] uploaded ${seed.assets.length} images to ${BUCKET}`);
}

main().catch((error) => {
  console.error("[catalog-images] failed:", error?.message || error);
  process.exitCode = 1;
});
