import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";
import {
  buildPaystackMetadata,
  isAdminEmail,
  toMinorUnits,
  verifyPaystackSignature,
} from "./core.ts";

describe("Paystack payment primitives", () => {
  it("converts whole KES amounts to Paystack's minor units", () => {
    assert.equal(toMinorUnits(1250), 125000);
    assert.throws(() => toMinorUnits(0), /positive whole number/);
    assert.throws(() => toMinorUnits(1.5), /positive whole number/);
  });

  it("verifies webhook signatures against the exact raw body", () => {
    const body = '{"event":"charge.success","data":{"id":123}}';
    const secret = "test-secret";
    const signature = createHmac("sha512", secret).update(body).digest("hex");

    assert.equal(verifyPaystackSignature(body, signature, secret), true);
    assert.equal(verifyPaystackSignature(`${body} `, signature, secret), false);
    assert.equal(verifyPaystackSignature(body, "invalid", secret), false);
    assert.equal(verifyPaystackSignature(body, null, secret), false);
  });

  it("matches admin emails case-insensitively and rejects empty allowlists", () => {
    assert.equal(isAdminEmail(" Admin@TouchAwards.co.ke ", "admin@touchawards.co.ke"), true);
    assert.equal(isAdminEmail("other@touchawards.co.ke", "admin@touchawards.co.ke"), false);
    assert.equal(isAdminEmail("admin@touchawards.co.ke", ""), false);
    assert.equal(isAdminEmail(null, "admin@touchawards.co.ke"), false);
  });

  it("tags Paystack metadata with TouchAwards storefront identity and custom fields", () => {
    const metadata = buildPaystackMetadata({
      orderId: "order-123",
      amountDueKes: 24500,
      deliverySlotName: "Nairobi Express",
      deliveryFeeKes: 500,
      orderTotalKes: 24500,
      itemCount: 4,
      company: "Brookhouse School",
      eventDate: "2026-12-15",
    });

    assert.equal(metadata.storefront, "TouchAwards");
    assert.equal(metadata.order_id, "order-123");
    assert.deepEqual(metadata.custom_fields, [
      { display_name: "Storefront", variable_name: "storefront", value: "TouchAwards" },
      { display_name: "Payment For", variable_name: "payment_for", value: "TouchAwards Order" },
      { display_name: "Order ID", variable_name: "order_id", value: "order-123" },
      { display_name: "Organization", variable_name: "organization", value: "Brookhouse School" },
      { display_name: "Ceremony Date", variable_name: "event_date", value: "2026-12-15" },
    ]);
  });
});
