import assert from "node:assert/strict";
import test from "node:test";
import { buildCatalogSeed, validateCatalogSeed } from "./catalog-data.mjs";

test("catalog seed contains every product and referenced local image", () => {
  const seed = buildCatalogSeed();

  assert.equal(seed.products.length > 0, true);
  assert.equal(validateCatalogSeed(seed).length, 0);
  assert.equal(
    seed.products.every(({ data }) =>
      seed.productImages.some((image) => image.productSlug === data.slug && image.isPrimary),
    ),
    true,
  );
});

test("catalog seed validation rejects duplicate product identifiers", () => {
  const seed = buildCatalogSeed();
  seed.products.push({ ...seed.products[0] });

  assert.deepEqual(validateCatalogSeed(seed), ["Duplicate product slug", "Duplicate product SKU"]);
});

test("catalog seed validation rejects image links without a product or asset", () => {
  const seed = buildCatalogSeed();
  seed.productImages.push({
    productSlug: "not-a-product",
    objectKey: "products/missing.webp",
    sortOrder: 0,
    altText: "Missing",
    isPrimary: true,
  });

  assert.deepEqual(validateCatalogSeed(seed), [
    "Image belongs to missing product not-a-product",
    "Image asset is missing from seed: products/missing.webp",
  ]);
});
