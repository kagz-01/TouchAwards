import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isAdminEmail, verifyPasswordTimingSafe } from "../payments/core.ts";

describe("TouchAwards Desk auth boundaries", () => {
  it("normalizes and enforces ADMIN_EMAILS allowlists strictly", () => {
    assert.equal(isAdminEmail("desk@touchawards.co.ke", "desk@touchawards.co.ke"), true);
    assert.equal(isAdminEmail("other@touchawards.co.ke", "desk@touchawards.co.ke"), false);
    assert.equal(isAdminEmail("desk@touchawards.co.ke", ""), false);
  });

  it("verifies TouchAwards Desk passwords with fixed-digest timing-safe comparison", () => {
    assert.equal(verifyPasswordTimingSafe("secret-desk-key", "secret-desk-key"), true);
    assert.equal(verifyPasswordTimingSafe("wrong", "secret-desk-key"), false);
    assert.equal(verifyPasswordTimingSafe("secret-desk-key", ""), false);
    assert.equal(verifyPasswordTimingSafe("", "secret-desk-key"), false);
  });
});
