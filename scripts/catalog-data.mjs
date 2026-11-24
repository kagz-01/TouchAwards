import { statSync } from "node:fs";
import { resolve } from "node:path";
import { ADDONS, MATERIALS, OCCASIONS, PACKS, PRODUCTS, SIZES, TYPES } from "../src/lib/catalog.ts";

function referenceItems() {
  return [
    ...OCCASIONS.map((data, sortOrder) => ({
      kind: "occasion",
      id: data.id,
      sortOrder,
      data,
    })),
    ...TYPES.map((data, sortOrder) => ({
      kind: "type",
      id: data.id,
      sortOrder,
      data,
    })),
    ...MATERIALS.map((data, sortOrder) => ({
      kind: "material",
      id: data.id,
      sortOrder,
      data,
    })),
    ...SIZES.map((data, sortOrder) => ({
      kind: "size",
      id: data.id,
      sortOrder,
      data,
    })),
    ...ADDONS.map((data, sortOrder) => ({
      kind: "addon",
      id: data.id,
      sortOrder,
      data,
    })),
    ...PACKS.map((data, sortOrder) => ({
      kind: "pack",
      id: data.id,
      sortOrder,
      data,
    })),
  ];
}

function uniqueImages(product) {
  return [...new Set([product.image, ...product.gallery])];
}

export function buildCatalogSeed(root = process.cwd()) {
  const products = PRODUCTS.map((data, sortOrder) => ({
    slug: data.slug,
    sku: data.sku,
    sortOrder,
    data,
  }));
  const productImages = PRODUCTS.flatMap((product) =>
    uniqueImages(product).map((src, sortOrder) => ({
      productSlug: product.slug,
      objectKey: src.replace(/^\/+/, ""),
      sortOrder,
      altText: product.name,
      isPrimary: src === product.image,
    })),
  );
  const imagePaths = new Set([
    ...productImages.map(({ objectKey }) => objectKey),
    ...OCCASIONS.map(({ image }) => image.replace(/^\/+/, "")),
  ]);
  const assets = [...imagePaths].sort().map((objectKey) => {
    if (!objectKey.startsWith("products/") || objectKey.split("/").includes("..")) {
      throw new Error(`Catalog image path is outside public/products: ${objectKey}`);
    }

    const filePath = resolve(root, "public", objectKey);
    const stat = statSync(filePath);
    const extension = objectKey.split(".").at(-1)?.toLowerCase();
    const mimeType =
      extension === "webp"
        ? "image/webp"
        : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : extension === "png"
            ? "image/png"
            : null;

    if (!mimeType || !stat.isFile()) {
      throw new Error(`Unsupported or missing catalog image: ${objectKey}`);
    }

    return { objectKey, mimeType, sizeBytes: stat.size };
  });

  return {
    products,
    productImages,
    assets,
    references: referenceItems(),
  };
}

export function validateCatalogSeed(seed) {
  const errors = [];
  const unique = (values, label) => {
    if (new Set(values).size !== values.length) errors.push(`Duplicate ${label}`);
  };

  unique(
    seed.products.map(({ slug }) => slug),
    "product slug",
  );
  unique(
    seed.products.map(({ sku }) => sku),
    "product SKU",
  );
  unique(
    seed.assets.map(({ objectKey }) => objectKey),
    "asset object key",
  );
  unique(
    seed.references.map(({ kind, id }) => `${kind}:${id}`),
    "reference item",
  );

  const publishedSlugs = new Set(seed.products.map(({ slug }) => slug));
  for (const image of seed.productImages) {
    if (!publishedSlugs.has(image.productSlug)) {
      errors.push(`Image belongs to missing product ${image.productSlug}`);
    }
    if (!seed.assets.some(({ objectKey }) => objectKey === image.objectKey)) {
      errors.push(`Image asset is missing from seed: ${image.objectKey}`);
    }
  }

  for (const product of seed.products) {
    if (!Array.isArray(product.data.prices) || product.data.prices.length !== 5) {
      errors.push(`Product ${product.slug} must have five quantity-break prices`);
    }
  }

  return errors;
}
