import { z } from "zod";
import { DEFAULT_CRAFT_SHOWCASE } from "./defaults.ts";

const craftShowcaseImageSchema = z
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
  }, "Upload a photo or enter a valid /products/ or https:// image URL.");

export const craftShowcaseItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(2).max(60),
  method: z.string().trim().min(2).max(60),
  caption: z.string().trim().max(220).default(""),
  rawImage: craftShowcaseImageSchema,
  brandedImage: craftShowcaseImageSchema,
  productSlug: z.string().trim().max(120).default(""),
});

export const storefrontContentSchema = z.object({
  announcement: z.object({
    mobile: z.string().trim().min(3).max(100),
    desktop: z.string().trim().min(3).max(240),
  }),
  homeHero: z.object({
    eyebrow: z.string().trim().min(3).max(100),
    title: z.string().trim().min(5).max(100),
    description: z.string().trim().min(20).max(400),
  }),
  contactBar: z
    .object({
      whatsappLabel: z.string().trim().min(3).max(100),
      hours: z.string().trim().min(3).max(100),
      leadTimeNote: z.string().trim().min(5).max(180),
    })
    .default({
      whatsappLabel: "Nairobi Workshop · Park Towers",
      hours: "Mon–Sat · 8:30 AM – 5:30 PM EAT",
      leadTimeNote: "Typical proof in 4 hours · engraving within 48 hours after sign-off",
    }),
  seoMeta: z
    .object({
      siteTagline: z.string().trim().min(5).max(140),
      defaultDescription: z.string().trim().min(20).max(300),
    })
    .default({
      siteTagline: "Trophies, Engraved Plaques & Custom Awards in Kenya",
      defaultDescription:
        "Order crystal trophies, wooden plaques, and engraved corporate or school awards across Kenya. Preview engraving before you pay.",
    }),
  craftShowcase: z.array(craftShowcaseItemSchema).min(1).max(6).default(DEFAULT_CRAFT_SHOWCASE),
});

export const saveSiteContentSchema = z.object({
  content: storefrontContentSchema,
  publish: z.boolean(),
});
