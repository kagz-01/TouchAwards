import { z } from "zod";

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
});

export const saveSiteContentSchema = z.object({
  content: storefrontContentSchema,
  publish: z.boolean(),
});
