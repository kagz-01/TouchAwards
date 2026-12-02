import { z } from "zod";

const entityId = z.string().uuid();

export const deliveryRiderSchema = z.object({
  id: entityId.optional(),
  name: z.string().trim().min(1).max(120),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(32)
    .regex(/^[+()\d.\s-]+$/, "Enter a valid phone number."),
  isActive: z.boolean().default(true),
});

export const deliverySlotSchema = z
  .object({
    id: entityId.optional(),
    name: z.string().trim().min(1).max(120),
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(1).max(24),
    extraFeeKes: z.number().int().min(0).max(100_000),
    places: z
      .array(z.enum(["nairobi", "upcountry"]))
      .min(1)
      .default(["nairobi", "upcountry"]),
    isActive: z.boolean().default(true),
  })
  .refine((slot) => slot.endHour > slot.startHour, {
    message: "The end time must be after the start time.",
    path: ["endHour"],
  });

export const deliverySlotsQuerySchema = z.object({
  place: z.enum(["nairobi", "upcountry"]),
});

export const deliveryAssignmentSchema = z.object({
  orderId: entityId,
  riderId: entityId,
  notes: z.string().trim().max(1000).default(""),
});

export type DeliveryRiderInput = z.infer<typeof deliveryRiderSchema>;
export type DeliverySlotInput = z.infer<typeof deliverySlotSchema>;
export type DeliveryAssignmentInput = z.infer<typeof deliveryAssignmentSchema>;
export type DeliverySlotsQuery = z.infer<typeof deliverySlotsQuerySchema>;
