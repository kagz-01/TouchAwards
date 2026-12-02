import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AdminQueuePayment } from "./admin-view.ts";
import { getOrderMetrics, matchesFilter, matchesSearch } from "./admin-view.ts";
import { adminOrderListSchema } from "./input.ts";

function payment(overrides: Partial<AdminQueuePayment> = {}): AdminQueuePayment {
  return {
    id: "TA-ORDER-42",
    payment_reference: "paystack-ref-42",
    contact: {
      name: "Amina Example",
      phone: "+254700000000",
      email: "amina@example.test",
      company: "Example School",
      kra: "",
      place: "nairobi",
      town: "Nairobi",
      eventDate: "",
      note: "",
    },
    lines: [
      {
        id: "line-1",
        slug: "star-plaque",
        qty: 1,
        engraving: { lines: ["Amina", "Recognition", ""], font: "classic" },
        names: ["Amina"],
        addons: [],
      },
    ],
    payment_status: "success",
    fulfillment_status: "proof",
    ...overrides,
  };
}

describe("admin order workbench filters", () => {
  it("bounds and defaults server-side order search and pagination", () => {
    assert.deepEqual(adminOrderListSchema.parse({}), {
      offset: 0,
      limit: 50,
      filter: "all",
      query: "",
    });
    assert.deepEqual(
      adminOrderListSchema.parse({
        offset: 100,
        limit: 100,
        filter: "payment_attention",
        query: "  TA-123  ",
      }),
      {
        offset: 100,
        limit: 100,
        filter: "payment_attention",
        query: "TA-123",
      },
    );
    assert.equal(
      adminOrderListSchema.safeParse({ offset: 0, limit: 101, filter: "all", query: "" }).success,
      false,
    );
  });

  it("keeps payment follow-up separate from paid proof decisions", () => {
    assert.equal(matchesFilter(payment({ payment_status: "pending" }), "payment_attention"), true);
    assert.equal(matchesFilter(payment({ payment_status: "failed" }), "payment_attention"), true);
    assert.equal(matchesFilter(payment({ payment_status: "success" }), "payment_attention"), false);
    assert.equal(matchesFilter(payment(), "proof"), true);
    assert.equal(matchesFilter(payment({ fulfillment_status: "change" }), "proof"), false);
  });

  it("searches case-insensitively across order, contact, and engraving fields", () => {
    const order = payment();
    assert.equal(matchesSearch(order, "TA-ORDER"), true);
    assert.equal(matchesSearch(order, "AMINA@EXAMPLE.TEST"), true);
    assert.equal(matchesSearch(order, "recognition"), true);
    assert.equal(matchesSearch(order, "not-present"), false);
  });

  it("counts mutually distinct work queues from the loaded records", () => {
    const metrics = getOrderMetrics([
      payment({ payment_status: "pending", fulfillment_status: "awaiting_payment" }),
      payment({ fulfillment_status: "proof" }),
      payment({ fulfillment_status: "production" }),
      payment({ fulfillment_status: "out" }),
    ]);

    assert.deepEqual(
      metrics.map(({ value }) => value),
      [1, 1, 1, 1],
    );
  });
});
