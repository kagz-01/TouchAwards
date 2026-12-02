import { createHmac, timingSafeEqual } from "node:crypto";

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
