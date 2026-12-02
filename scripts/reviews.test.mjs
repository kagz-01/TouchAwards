import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createServer } from "vite";

const productSlug = "m568-orbital-crystal-award";
const validReview = (overrides = {}) => ({
  productSlug,
  displayName: "Synthetic Reviewer",
  phone: "+254 700 000 001",
  email: "reviewer@example.test",
  rating: 5,
  title: "A thoughtful award",
  body: "The engraving was clear and the award looked excellent at our ceremony.",
  ...overrides,
});

test("customer reviews migration is repeatable and moderation events cannot be changed", async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL("../migrations/0002_payments.sql", import.meta.url), "utf8"));
    const migration = await readFile(
      new URL("../migrations/0007_customer_reviews.sql", import.meta.url),
      "utf8",
    );
    await db.exec(migration);
    await db.exec(migration);
    await db.query(
      `INSERT INTO store_customer_reviews (
         id, product_slug, display_name, reviewer_phone, reviewer_phone_digits,
         reviewer_email, rating, body
       )
       VALUES (
         'RV-00000000-0000-4000-8000-000000000001', 'sample-award', 'Reviewer',
         '+254700000000', '254700000000', 'reviewer@example.test', 5,
         'A good award with excellent engraving.'
       )`,
    );
    await assert.rejects(
      db.query(
        `INSERT INTO store_customer_reviews (
           id, product_slug, display_name, reviewer_phone, reviewer_phone_digits,
           rating, body
         )
         VALUES (
           'RV-00000000-0000-4000-8000-000000000002', 'sample-award', 'Reviewer',
           '+254700000000', '254700000000', 6, 'A good award with excellent engraving.'
         )`,
      ),
      /check constraint/i,
    );
    await assert.rejects(
      db.query(
        `INSERT INTO store_customer_reviews (
           id, product_slug, display_name, reviewer_phone, reviewer_phone_digits,
           rating, body, status
         )
         VALUES (
           'RV-00000000-0000-4000-8000-000000000003', 'sample-award', 'Reviewer',
           '+254700000000', '254700000000', 5, 'A good award with excellent engraving.',
           'visible'
         )`,
      ),
      /check constraint/i,
    );
    await db.query(
      `INSERT INTO store_customer_review_moderation_events (
         review_id, admin_email, from_status, to_status
       )
       VALUES (
         'RV-00000000-0000-4000-8000-000000000001', 'admin@example.test',
         'pending', 'approved'
       )`,
    );
    await assert.rejects(
      db.query(
        "UPDATE store_customer_review_moderation_events SET note = 'edited' WHERE review_id = $1",
        ["RV-00000000-0000-4000-8000-000000000001"],
      ),
      /append-only/i,
    );
    await assert.rejects(
      db.query(
        "DELETE FROM store_customer_review_moderation_events WHERE review_id = $1",
        ["RV-00000000-0000-4000-8000-000000000001"],
      ),
      /append-only/i,
    );
    await assert.rejects(
      db.query("TRUNCATE store_customer_review_moderation_events"),
      /append-only/i,
    );
  } finally {
    await db.close();
  }
});

test("review validation, paid-order matching, public privacy, moderation, and contact limits", async () => {
  const previousDatabaseUrl = process.env.DATABASE_URL;
  const previousAdminEmails = process.env.ADMIN_EMAILS;
  process.env.DATABASE_URL = "";
  process.env.ADMIN_EMAILS = "admin@example.test";
  const vite = await createServer({
    configFile: "vite.config.ts",
    server: { middlewareMode: true },
    appType: "custom",
    clearScreen: false,
  });

  try {
    const sql = await (await vite.ssrLoadModule("/src/lib/db.ts")).getSql();
    const input = await vite.ssrLoadModule("/src/lib/reviews/input.ts");
    const reviews = await vite.ssrLoadModule("/src/lib/reviews/service.server.ts");
    assert.equal(input.customerReviewSchema.safeParse(validReview()).success, true);
    assert.equal(input.customerReviewSchema.safeParse(validReview({ rating: 6 })).success, false);
    assert.equal(input.customerReviewSchema.safeParse(validReview({ body: "Too short." })).success, false);

    await sql.query(
      `INSERT INTO store_orders (
         id, payment_reference, contact, lines, subtotal_kes, total_kes,
         amount_due_kes, amount_paid_kes, payment_status, fulfillment_status, paid_at
       )
       VALUES (
         '00000000-0000-4000-8000-000000000001', 'TA-REVIEW-PAID',
         $1::jsonb, $2::jsonb, 12000, 12000, 12000, 12000, 'success', 'proof', now()
       )`,
      [
        JSON.stringify({ name: "Synthetic Customer", phone: "+254700000001", email: "reviewer@example.test" }),
        JSON.stringify([{ slug: productSlug, qty: 1 }]),
      ],
    );

    const verified = await reviews.createCustomerReview(validReview());
    assert.equal(verified.status, "pending");
    assert.deepEqual(await reviews.listApprovedCustomerReviews({}), []);
    const pending = await reviews.listAdminCustomerReviews({ status: "pending" }, "admin@example.test");
    assert.equal(pending.length, 1);
    assert.equal(pending[0].isVerifiedPurchase, true);
    assert.equal("reviewerEmail" in pending[0], false);
    assert.equal("reviewerPhone" in pending[0], false);

    await assert.rejects(
      reviews.listAdminCustomerReviews({ status: "all" }, "other@example.test"),
      /not allowed/i,
    );
    await reviews.moderateAdminCustomerReview(
      { reviewId: verified.id, status: "approved", note: "" },
      "admin@example.test",
    );
    const published = await reviews.listApprovedCustomerReviews({});
    assert.equal(published.length, 1);
    assert.equal(published[0].isVerifiedPurchase, true);
    assert.equal("reviewerEmail" in published[0], false);
    assert.equal("reviewerPhone" in published[0], false);
    await assert.rejects(
      reviews.moderateAdminCustomerReview(
        { reviewId: verified.id, status: "approved", note: "" },
        "admin@example.test",
      ),
      /already has that status/i,
    );

    const unverified = await reviews.createCustomerReview(
      validReview({
        displayName: "Another Reviewer",
        phone: "+254 700 000 002",
        email: "",
      }),
    );
    const unverifiedAdmin = await reviews.listAdminCustomerReviews(
      { status: "pending" },
      "admin@example.test",
    );
    assert.equal(
      unverifiedAdmin.find((review) => review.id === unverified.id)?.isVerifiedPurchase,
      false,
    );

    const repeatedContact = validReview({
      displayName: "Rate Limit Reviewer",
      phone: "+254 700 000 003",
      email: "",
    });
    await reviews.createCustomerReview(repeatedContact);
    await reviews.createCustomerReview(repeatedContact);
    await reviews.createCustomerReview(repeatedContact);
    await assert.rejects(
      reviews.createCustomerReview(repeatedContact),
      (error) => error.status === 429,
    );

    const [events] = await sql.query(
      "SELECT count(*)::int AS total FROM store_customer_review_moderation_events WHERE review_id = $1",
      [verified.id],
    );
    assert.equal(events.total, 1);
  } finally {
    await vite.close();
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previousAdminEmails;
  }
});
