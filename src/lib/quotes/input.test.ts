import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextQuoteStatuses, quoteRequestSchema } from "./input.ts";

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
});
