import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextQuoteStatuses, quoteOfferSchema, quoteRequestSchema } from "./input.ts";

describe("quote request validation and workflow", () => {
  it("trims and accepts valid quote details with optional fields omitted", () => {
    const result = quoteRequestSchema.parse({
      name: "  Amina Example ",
      phone: " +254 700 000 000 ",
    });

    assert.equal(result.name, "Amina Example");
    assert.equal(result.phone, "+254 700 000 000");
    assert.equal(result.email, "");
    assert.equal(result.context, "");
  });

  it("rejects malformed email, calendar date, and oversized text", () => {
    assert.equal(
      quoteRequestSchema.safeParse({
        name: "Amina",
        phone: "0700000000",
        email: "not-an-email",
      }).success,
      false,
    );
    assert.equal(
      quoteRequestSchema.safeParse({
        name: "Amina",
        phone: "0700000000",
        eventDate: "2026-02-31",
      }).success,
      false,
    );
    assert.equal(
      quoteRequestSchema.safeParse({
        name: "Amina",
        phone: "0700000000",
        message: "x".repeat(3001),
      }).success,
      false,
    );
  });

  it("keeps terminal quote outcomes closed to further status transitions", () => {
    assert.deepEqual(nextQuoteStatuses.new, ["contacted", "closed"]);
    assert.deepEqual(nextQuoteStatuses.quoted, ["contacted", "won", "closed"]);
    assert.deepEqual(nextQuoteStatuses.won, []);
    assert.deepEqual(nextQuoteStatuses.closed, []);
  });

  it("accepts a bounded, valid quote offer and rejects invalid totals or dates", () => {
    const offer = quoteOfferSchema.parse({
      quoteId: "QT-123e4567-e89b-12d3-a456-426614174000",
      totalKes: 25000,
      notes: "Delivery included",
      validUntil: "2026-12-31",
    });
    assert.equal(offer.totalKes, 25000);

    assert.equal(
      quoteOfferSchema.safeParse({
        quoteId: offer.quoteId,
        totalKes: 0,
      }).success,
      false,
    );
    assert.equal(
      quoteOfferSchema.safeParse({
        quoteId: offer.quoteId,
        totalKes: 25000,
        validUntil: "2026-02-31",
      }).success,
      false,
    );
  });
});
