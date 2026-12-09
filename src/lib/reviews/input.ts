import { z } from "zod";

export const customerReviewSchema = z.object({
  productSlug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  displayName: z.string().trim().min(1).max(80),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(32)
    .regex(/^[+()\d.\s-]+$/, "Enter a valid phone number.")
    .refine((value) => value.replace(/\D/g, "").length >= 7, "Enter a valid phone number."),
  email: z
    .string()
    .trim()
    .max(254)
    .refine(
      (value) => !value || z.string().email().safeParse(value).success,
      "Enter a valid email address.",
    )
    .default(""),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).default(""),
  body: z.string().trim().min(20).max(2000),
});

export const customerReviewListSchema = z.object({
  productSlug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

export const adminCustomerReviewListSchema = z.object({
  status: z.enum(["all", "pending", "approved", "rejected"]).default("all"),
});

export const moderateCustomerReviewSchema = z.object({
  reviewId: z.string().regex(/^RV-[0-9a-f-]{36}$/i),
  status: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(500).default(""),
});

export const deleteCustomerReviewSchema = z.object({
  reviewId: z.string().regex(/^RV-[0-9a-f-]{36}$/i),
});

export type CustomerReviewInput = z.infer<typeof customerReviewSchema>;
export type CustomerReviewStatus = "pending" | "approved" | "rejected";
