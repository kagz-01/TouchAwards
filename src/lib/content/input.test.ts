import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SITE_CONTENT } from "./defaults.ts";
import { saveSiteContentSchema } from "./input.ts";

test("storefront content accepts bounded copy for approved customer surfaces", () => {
  const result = saveSiteContentSchema.safeParse({
    content: DEFAULT_SITE_CONTENT,
    publish: true,
  });
  assert.equal(result.success, true);
});

test("storefront content rejects blank or oversized copy", () => {
  assert.equal(
    saveSiteContentSchema.safeParse({
      content: {
        ...DEFAULT_SITE_CONTENT,
        homeHero: { ...DEFAULT_SITE_CONTENT.homeHero, title: "" },
      },
      publish: true,
    }).success,
    false,
  );
  assert.equal(
    saveSiteContentSchema.safeParse({
      content: {
        ...DEFAULT_SITE_CONTENT,
        announcement: {
          ...DEFAULT_SITE_CONTENT.announcement,
          mobile: "x".repeat(101),
        },
      },
      publish: false,
    }).success,
    false,
  );
  assert.equal(
    saveSiteContentSchema.safeParse({
      content: {
        ...DEFAULT_SITE_CONTENT,
        craftShowcase: [
          {
            id: "uv-flag",
            label: "Flag · Executive",
            method: "Full Color UV",
            caption: "Dual image showcase",
            rawImage: "https://cdn.example.com/raw.webp",
            brandedImage: "https://cdn.example.com/branded.webp",
            productSlug: "africrest-crystal-award",
          },
        ],
      },
      publish: true,
    }).success,
    true,
  );
});
