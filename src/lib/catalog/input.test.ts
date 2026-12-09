import assert from "node:assert/strict";
import test from "node:test";
import { OCCASIONS, PRODUCTS } from "../catalog.ts";
import {
  adminCatalogOccasionSchema,
  adminCatalogPackSchema,
  adminCatalogProductSchema,
} from "./input.ts";

function productInput(overrides: Record<string, unknown> = {}) {
  const product = PRODUCTS[0];
  return {
    templateSlug: product.slug,
    slug: "new-award-design",
    sku: "AWD-NEW",
    name: "New award design",
    blurb: "A new design for a team achievement.",
    story: "A clear product description that gives a buyer useful context.",
    ideal: "School and team recognition.",
    occasions: ["school"],
    subs: ["prize"],
    type: "plaque",
    material: "wood",
    prices: [1000, 900, 850, 800, 750],
    lead: 3,
    ready: true,
    kenyan: false,
    best: false,
    sortOrder: 20,
    isPublished: false,
    ...overrides,
  };
}

test("catalog updates keep existing slugs stable for order history", () => {
  const product = PRODUCTS[0];
  const result = adminCatalogProductSchema.safeParse(
    productInput({
      targetSlug: product.slug,
      templateSlug: undefined,
      slug: "renamed-existing-award",
    }),
  );
  assert.equal(result.success, false);
  if (!result.success) {
    assert.match(result.error.issues[0]?.message ?? "", /cannot be changed/i);
  }
});

test("new catalog products require a valid template and five safe KES price breaks", () => {
  assert.equal(adminCatalogProductSchema.safeParse(productInput()).success, true);
  assert.equal(
    adminCatalogProductSchema.safeParse(
      productInput({
        templateSlug: undefined,
        image:
          "https://example.supabase.co/storage/v1/object/public/catalog-media/products/award.webp",
        gallery: [
          "https://example.supabase.co/storage/v1/object/public/catalog-media/products/award.webp",
        ],
      }),
    ).success,
    true,
  );
  assert.equal(
    adminCatalogProductSchema.safeParse(
      productInput({
        templateSlug: undefined,
        image: "http://insecure.example.com/award.webp",
      }),
    ).success,
    false,
  );
  assert.equal(
    adminCatalogProductSchema.safeParse(productInput({ templateSlug: undefined })).success,
    false,
  );
  assert.equal(
    adminCatalogProductSchema.safeParse(productInput({ prices: [1000, -1, 850, 800, 750] }))
      .success,
    false,
  );
});

test("award packs require bounded quantities and stable IDs", () => {
  const pack = {
    id: "school-prize-giving",
    title: "School prize-giving",
    blurb: "A consistent collection for a school's main annual awards.",
    items: [{ slug: PRODUCTS[0].slug, qty: 30, note: "Class awards" }],
    sortOrder: 1,
    isPublished: true,
  };
  assert.equal(adminCatalogPackSchema.safeParse(pack).success, true);
  assert.equal(
    adminCatalogPackSchema.safeParse({ ...pack, targetId: pack.id, id: "renamed-pack" }).success,
    false,
  );
  assert.equal(
    adminCatalogPackSchema.safeParse({
      ...pack,
      items: [{ ...pack.items[0], qty: 501 }],
    }).success,
    false,
  );
});

test("occasion categories keep stable IDs and unique, safe subcategories", () => {
  const category = OCCASIONS[0];
  const input = {
    ...category,
    targetId: category.id,
    sortOrder: 0,
    isPublished: true,
  };
  assert.equal(adminCatalogOccasionSchema.safeParse(input).success, true);
  assert.equal(
    adminCatalogOccasionSchema.safeParse({
      ...input,
      id: category.id === "school" ? "corporate" : "school",
    }).success,
    false,
  );
  assert.equal(
    adminCatalogOccasionSchema.safeParse({
      ...input,
      subs: [category.subs[0], category.subs[0]],
    }).success,
    false,
  );
  assert.equal(
    adminCatalogOccasionSchema.safeParse({ ...input, image: "/products/../../private.svg" })
      .success,
    false,
  );
});

test("product blurbs up to 400 characters remain valid", () => {
  const longBlurb =
    "A precision-crafted crystal recognition piece designed to honour outstanding achievement. Clear, substantial, and fully customisable with engraving or logo application — the perfect centrepiece for employee excellence awards, corporate milestones, and distinguished service recognition.";
  assert.equal(
    adminCatalogProductSchema.safeParse(productInput({ blurb: longBlurb })).success,
    true,
  );
});
