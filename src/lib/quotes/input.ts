import { z } from "zod";

function isCalendarDate(value: string) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export const quoteRequestSchema = z.object({
  organisation: z.string().trim().max(120).default(""),
  name: z.string().trim().min(1).max(120),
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
      "Enter a valid email.",
    )
    .default(""),
  quantity: z.string().trim().max(40).default(""),
  eventDate: z
    .string()
    .trim()
    .max(10)
    .refine(isCalendarDate, "Enter a valid event date.")
    .default(""),
  budget: z.string().trim().max(160).default(""),
  interest: z.string().trim().max(2000).default(""),
  message: z.string().trim().max(3000).default(""),
  context: z.string().trim().max(8000).default(""),
});

export const quoteStatusSchema = z.object({
  quoteId: z.string().regex(/^QT-[0-9a-f-]{36}$/i),
  status: z.enum(["contacted", "quoted", "won", "closed"]),
});

export const quoteOfferSchema = z.object({
  quoteId: z.string().regex(/^QT-[0-9a-f-]{36}$/i),
  totalKes: z.number().int().min(1).max(100_000_000),
  notes: z.string().trim().max(2000).default(""),
  validUntil: z
    .string()
    .trim()
    .max(10)
    .refine(isCalendarDate, "Enter a valid expiry date.")
    .default(""),
});

export const quoteMetaSchema = z.object({
  quoteId: z.string().regex(/^QT-[0-9a-f-]{36}$/i),
  assignee: z.string().trim().max(120).default(""),
  internalNotes: z.string().trim().max(2000).default(""),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;
export type QuoteStatus = z.infer<typeof quoteStatusSchema>["status"];
export type QuoteOfferInput = z.infer<typeof quoteOfferSchema>;

export const nextQuoteStatuses: Record<string, QuoteStatus[]> = {
  new: ["contacted", "closed"],
  contacted: ["quoted", "closed"],
  quoted: ["contacted", "won", "closed"],
  won: [],
  closed: [],
};
