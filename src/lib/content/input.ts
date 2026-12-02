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
});

export const saveSiteContentSchema = z.object({
  content: storefrontContentSchema,
  publish: z.boolean(),
});
