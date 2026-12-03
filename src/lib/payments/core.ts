import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const KES_MINOR_UNITS = 100;

export function toMinorUnits(amountKes: number): number {
  if (!Number.isSafeInteger(amountKes) || amountKes <= 0) {
    throw new Error("Payment amount must be a positive whole number of Kenyan shillings.");
  }
  const amount = amountKes * KES_MINOR_UNITS;
  if (!Number.isSafeInteger(amount)) {
    throw new Error("Payment amount is outside the supported range.");
  }
  return amount;
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature || !/^[a-f\d]{128}$/i.test(signature) || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function verifyPasswordTimingSafe(input: string, expected: string): boolean {
  if (!expected || !input) return false;
  const inputDigest = createHash("sha256").update(input, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(inputDigest, expectedDigest);
}

export function isAdminEmail(email: string | null | undefined, allowlist: string): boolean {
  if (!email) return false;
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return false;
  return allowlist
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalizedEmail);
}

export type PaystackCustomField = {
  display_name: string;
  variable_name: string;
  value: string;
};

/** Build Touch Line Branding Ltd multi-storefront Paystack transaction metadata. */
export function buildPaystackMetadata(input: {
  orderId: string;
  amountDueKes: number;
  deliverySlotName: string | null;
  deliveryFeeKes: number;
  orderTotalKes: number;
  itemCount: number;
  company?: string | null;
  eventDate?: string | null;
}) {
  const customFields: PaystackCustomField[] = [
    {
      display_name: "Storefront",
      variable_name: "storefront",
      value: "TouchAwards",
    },
    {
      display_name: "Payment For",
      variable_name: "payment_for",
      value: "TouchAwards Order",
    },
    {
      display_name: "Order ID",
      variable_name: "order_id",
      value: input.orderId,
    },
  ];
  const company = input.company?.trim();
  if (company) {
    customFields.push({
      display_name: "Organization",
      variable_name: "organization",
      value: company.slice(0, 120),
    });
  }
  const eventDate = input.eventDate?.trim();
  if (eventDate) {
    customFields.push({
      display_name: "Ceremony Date",
      variable_name: "event_date",
      value: eventDate,
    });
  }

  return {
    storefront: "TouchAwards" as const,
    order_id: input.orderId,
    amount_due_kes: input.amountDueKes,
    delivery_slot_name: input.deliverySlotName,
    delivery_fee_kes: input.deliveryFeeKes,
    order_total_kes: input.orderTotalKes,
    item_count: input.itemCount,
    custom_fields: customFields,
  };
}
