import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens.");

const imagePathSchema = z
  .string()
  .trim()
  .min(2)
  .max(600)
  .refine((value) => {
    if (value.startsWith("/products/")) {
      return /^\/products\/[A-Za-z0-9._/-]+$/.test(value) && !value.split("/").includes("..");
    }
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }, "Use a /products/... path or a valid https:// image URL.");

const occasionIdSchema = z.enum(["corporate", "school", "sports", "community", "personal"]);
const occasionSubSchema = z.object({
  id: slugSchema,
  label: z.string().trim().min(2).max(80),
});

const occasionDataSchema = z.object({
  id: occasionIdSchema,
  title: z.string().trim().min(2).max(120),
  short: z.string().trim().min(2).max(40),
  lede: z.string().trim().min(10).max(300),
  image: imagePathSchema,
  subs: z.array(occasionSubSchema).min(1).max(30),
});

function validateOccasionSubcategories(
  occasion: z.infer<typeof occasionDataSchema>,
  context: z.RefinementCtx,
) {
  const ids = occasion.subs.map((sub) => sub.id);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({
      code: "custom",
      message: "Each subcategory needs a unique ID.",
      path: ["subs"],
    });
  }
}

export const catalogOccasionSchema = occasionDataSchema.superRefine(validateOccasionSubcategories);

export const adminCatalogOccasionSchema = occasionDataSchema
  .extend({
    targetId: occasionIdSchema.optional(),
    sortOrder: z.number().int().min(0).max(100_000),
    isPublished: z.boolean(),
  })
  .superRefine((input, context) => {
    validateOccasionSubcategories(input, context);
    if (input.targetId && input.id !== input.targetId) {
      context.addIssue({
        code: "custom",
        message: "An existing category ID cannot be changed because products use it.",
        path: ["id"],
      });
    }
  });

export const productDataSchema = z.object({
  slug: slugSchema,
  legacySlug: slugSchema.optional(),
  catalogTags: z.array(z.string().max(40)).max(30).optional(),
  sku: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  image: imagePathSchema,
  gallery: z.array(imagePathSchema).min(1).max(12),
  blurb: z.string().trim().min(5).max(400),
  story: z.string().trim().min(10).max(1200),
  ideal: z.string().trim().min(3).max(300),
  occasions: z.array(z.enum(["corporate", "school", "sports", "community", "personal"])).min(1),
  subs: z.array(z.string().trim().min(1).max(40)).max(20),
  type: z.enum(["crystal", "plaque", "trophy", "desk", "medals", "lapels", "flags", "corporate"]),
  material: z.enum(["crystal", "glass", "acrylic", "wood", "metal", "marble", "mixed"]),
  prices: z.tuple([
    z.number().int().min(1).max(10_000_000),
    z.number().int().min(1).max(10_000_000),
    z.number().int().min(1).max(10_000_000),
    z.number().int().min(1).max(10_000_000),
    z.number().int().min(1).max(10_000_000),
  ]),
  cm: z.string().trim().min(1).max(40),
  lead: z.number().int().min(1).max(90),
  ready: z.boolean().optional(),
  kenyan: z.boolean().optional(),
  best: z.boolean().optional(),
  lines: z.union([z.literal(2), z.literal(3)]),
  family: z.string().trim().min(1).max(80).optional(),
  sized: z.boolean().optional(),
  plate: z.object({
    top: z.string().regex(/^\d+(?:\.\d+)?%$/),
    left: z.string().regex(/^\d+(?:\.\d+)?%$/),
    width: z.string().regex(/^\d+(?:\.\d+)?%$/),
    height: z
      .string()
      .regex(/^\d+(?:\.\d+)?%$/)
      .optional(),
    ink: z.enum(["ink", "paper"]),
  }),
});

export const adminCatalogProductSchema = z
  .object({
    targetSlug: slugSchema.optional(),
    templateSlug: slugSchema.optional(),
    slug: slugSchema,
    sku: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[A-Za-z0-9-]+$/),
    name: z.string().trim().min(2).max(120),
    image: imagePathSchema.optional(),
    gallery: z.array(imagePathSchema).min(1).max(12).optional(),
    blurb: z.string().trim().min(5).max(400),
    story: z.string().trim().min(10).max(1200),
    ideal: z.string().trim().min(3).max(300),
    occasions: z
      .array(z.enum(["corporate", "school", "sports", "community", "personal"]))
      .min(1)
      .max(5),
    subs: z.array(z.string().trim().min(1).max(40)).max(20),
    type: z.enum(["crystal", "plaque", "trophy", "desk", "medals", "lapels", "flags", "corporate"]),
    material: z.enum(["crystal", "glass", "acrylic", "wood", "metal", "marble", "mixed"]),
    prices: z.tuple([
      z.number().int().min(1).max(10_000_000),
      z.number().int().min(1).max(10_000_000),
      z.number().int().min(1).max(10_000_000),
      z.number().int().min(1).max(10_000_000),
      z.number().int().min(1).max(10_000_000),
    ]),
    cm: z.string().trim().min(1).max(40).optional(),
    lead: z.number().int().min(1).max(90),
    lines: z.union([z.literal(2), z.literal(3)]).optional(),
    plate: productDataSchema.shape.plate.optional(),
    ready: z.boolean(),
    kenyan: z.boolean(),
    best: z.boolean(),
    sortOrder: z.number().int().min(0).max(100_000),
    isPublished: z.boolean(),
  })
  .superRefine((input, context) => {
    if (input.targetSlug && input.slug !== input.targetSlug) {
      context.addIssue({
        code: "custom",
        message: "An existing product slug cannot be changed because orders refer to it.",
        path: ["slug"],
      });
    }
    if (!input.targetSlug && !input.templateSlug && !input.image) {
      context.addIssue({
        code: "custom",
        message: "Choose a starter award or upload a product photo for this new award.",
        path: ["templateSlug"],
      });
    }
  });

const packItemSchema = z.object({
  slug: slugSchema,
  qty: z.number().int().min(1).max(500),
  note: z.string().trim().min(1).max(80),
});

export const catalogPackSchema = z.object({
  id: slugSchema,
  title: z.string().trim().min(2).max(120),
  blurb: z.string().trim().min(5).max(300),
  items: z.array(packItemSchema).min(1).max(50),
});

export const adminCatalogPackSchema = catalogPackSchema
  .extend({
    targetId: slugSchema.optional(),
    sortOrder: z.number().int().min(0).max(100_000),
    isPublished: z.boolean(),
  })
  .superRefine((input, context) => {
    if (input.targetId && input.id !== input.targetId) {
      context.addIssue({
        code: "custom",
        message: "An existing pack ID cannot be changed because customers may have saved it.",
        path: ["id"],
      });
    }
  });

export type AdminCatalogProductInput = z.infer<typeof adminCatalogProductSchema>;
export type AdminCatalogPackInput = z.infer<typeof adminCatalogPackSchema>;
export type AdminCatalogOccasionInput = z.infer<typeof adminCatalogOccasionSchema>;
