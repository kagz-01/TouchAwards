import { z } from "zod";
import type { BrandingMethodId } from "@/lib/branding";

const customizationPayloadSchema = z.object({
  product_name: z.string().trim().max(180),
  customization_type: z.string().trim().max(80),
  text_elements: z
    .array(
      z.object({
        text: z.string().max(120),
        font: z.string().max(80),
        size: z.number().min(6).max(200),
        color: z.string().max(40),
        x: z.number(),
        y: z.number(),
        bold: z.boolean(),
        italic: z.boolean(),
      }),
    )
    .max(30),
  has_logo: z.boolean(),
  bulk_names: z.array(z.string().trim().max(100)).max(500),
  preview_url: z.string().url().max(500).nullable().optional(),
});

const lineSchema = z.object({
  id: z.string().min(1).max(80),
  slug: z.string().min(1).max(160),
  qty: z.number().int().min(1).max(500),
  sizeId: z.string().max(40).optional(),
  engraving: z.object({
    lines: z.tuple([z.string().max(100), z.string().max(100), z.string().max(100)]),
    font: z.enum(["classic", "modern", "caps"]),
    logoScale: z.number().min(0.65).max(1.35).optional(),
    brandingMethod: z
      .enum(["laser-etch", "sandblast", "co2-laser", "laser-mark", "uv-print"])
      .optional() satisfies z.ZodType<BrandingMethodId | undefined>,
    customPreviewUrl: z.string().url().max(500).optional(),
    customSummary: z.string().trim().max(500).optional(),
    customizationPayload: customizationPayloadSchema.optional(),
  }),
  names: z.array(z.string().trim().min(1).max(100)).max(500),
  addons: z
    .array(z.enum(["box", "card", "ribbon"]))
    .max(3)
    .refine((addons) => new Set(addons).size === addons.length, "Extras must not be repeated."),
});

export const checkoutInputSchema = z
  .object({
    lines: z.array(lineSchema).min(1).max(50),
    contact: z.object({
      name: z.string().trim().min(1).max(120),
      phone: z.string().trim().min(9).max(32),
      email: z.string().trim().email().max(254),
      company: z.string().trim().max(200),
      kra: z.string().trim().max(30),
      place: z.enum(["nairobi", "upcountry", "pickup"]),
      town: z.string().trim().max(100),
      eventDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .or(z.literal("")),
      note: z.string().trim().max(2000),
    }),
    code: z.string().trim().max(40),
    deliverySlotId: z.string().uuid().optional(),
    acknowledgedTiming: z.boolean(),
  })
  .superRefine((input, context) => {
    if (input.contact.place === "pickup" && input.deliverySlotId) {
      context.addIssue({
        code: "custom",
        path: ["deliverySlotId"],
        message: "Pickup orders do not use a delivery window.",
      });
    }
    if (input.contact.place !== "pickup" && !input.deliverySlotId) {
      context.addIssue({
        code: "custom",
        path: ["deliverySlotId"],
        message: "Choose an available delivery window.",
      });
    }
  });

export const paymentReferenceSchema = z.object({
  reference: z.string().regex(/^TA-[0-9a-f-]{36}$/i),
});

export const proofDecisionSchema = z.object({
  orderId: z.string().uuid(),
  reference: z.string().regex(/^TA-[0-9a-f-]{36}$/i),
  action: z.enum(["approve", "request_change"]),
  note: z.string().trim().max(2000),
  lines: z.array(lineSchema).min(1).max(50),
});

export const adminStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["proof", "change", "approved", "production", "check", "out", "delivered"]),
});

export const adminReversalSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["cancelled", "refunded"]),
  reason: z.string().trim().max(300).default(""),
  issueRefund: z.boolean().optional(),
  refundAmountKes: z.number().int().positive().max(10_000_000).optional(),
});

export const adminReconcileSchema = z.object({
  orderId: z.string().uuid(),
  toFulfillmentStatus: z.enum([
    "awaiting_payment",
    "proof",
    "change",
    "approved",
    "production",
    "check",
    "out",
    "delivered",
    "cancelled",
    "refunded",
  ]),
  toPaymentStatus: z.enum(["initializing", "pending", "success", "failed"]).optional(),
  paymentMethod: z.enum([
    "mpesa_manual",
    "paystack",
    "bank_transfer",
    "cash",
    "other",
  ]),
  amountKes: z.number().int().min(0).max(10_000_000).default(0),
  proofReference: z.string().trim().min(2).max(160),
  proofUrl: z
    .string()
    .trim()
    .max(600)
    .refine((v) => !v || v.startsWith("https://") || v.startsWith("/"), {
      message: "Proof URL must use HTTPS or a site-relative path.",
    })
    .optional()
    .default(""),
  note: z.string().trim().max(500).default(""),
});

export const adminConciergeOfferSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().min(5).max(600),
  suggestedSlugs: z.array(z.string().trim().min(1).max(120)).max(6).default([]),
  complimentaryTouch: z.string().trim().max(180).default(""),
  allowBrowseAll: z.boolean().default(true),
});

export const customerResolveActionSchema = z.object({
  orderId: z.string().uuid(),
  token: z.string().trim().min(8).max(120),
  action: z.enum(["swap", "confirm_topup", "full_refund"]),
  newSlug: z.string().trim().max(120).optional(),
  topupRef: z.string().trim().max(120).optional(),
});

export const adminPreDispatchPhotoSchema = z.object({
  orderId: z.string().uuid(),
  photoUrl: z
    .string()
    .trim()
    .min(1)
    .max(600)
    .refine((value) => value.startsWith("https://") || value.startsWith("/"), {
      message: "Photo URL must use HTTPS or a site-relative path.",
    }),
});

export const adminCustomerNoteSchema = z.object({
  customerKey: z.string().trim().min(1).max(254),
  adminLabel: z.string().trim().max(60).default(""),
  adminNotes: z.string().trim().max(2000).default(""),
});

export const adminOrderListSchema = z.object({
  offset: z.number().int().min(0).max(1_000_000).default(0),
  limit: z.number().int().min(1).max(100).default(50),
  filter: z
    .enum([
      "all",
      "paid_active",
      "payment_attention",
      "failed",
      "proof",
      "change",
      "approved",
      "production",
      "check",
      "out",
      "delivered",
      "cancelled",
      "refunded",
      "manual_refund",
    ])
    .default("all"),
  query: z.string().trim().max(120).default(""),
});

export const customerOrderLookupSchema = z.object({
  orderId: z.string().uuid(),
  reference: paymentReferenceSchema.shape.reference,
});

export const adminOrderLookupSchema = z.object({
  orderId: z.string().uuid(),
});

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
