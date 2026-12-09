import { randomUUID } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { assertSameSiteRequest } from "@/lib/auth/isolation.server";
import { getPublicCatalogData } from "@/lib/catalog/service.server";
import { getSql } from "@/lib/db";
import {
  adminCustomerReviewListSchema,
  customerReviewListSchema,
  customerReviewSchema,
  deleteCustomerReviewSchema,
  moderateCustomerReviewSchema,
  type CustomerReviewInput,
  type CustomerReviewStatus,
} from "./input";

type PublicReviewRow = {
  id: string;
  product_slug: string;
  display_name: string;
  rating: number;
  title: string;
  body: string;
  is_verified_purchase: boolean;
  created_at: string;
};

type AdminReviewRow = PublicReviewRow & {
  status: CustomerReviewStatus;
};

export class CustomerReviewError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CustomerReviewError";
    this.status = status;
  }
}

function assertAdminEmail(adminActor: AdminActor): string {
  const actor = authorizeAdminActor(adminActor);
  if (!actor) {
    throw new CustomerReviewError("You are not allowed to manage customer reviews.", 403);
  }
  return actor;
}

function assertReviewSubmissionRequest() {
  let request: Request;
  try {
    request = getRequest();
  } catch (error) {
    if (error instanceof Error && error.message.includes("No StartEvent")) return;
    throw error;
  }
  assertSameSiteRequest();
  if (request && request.method !== "POST") {
    throw new CustomerReviewError("Reviews must be submitted securely.", 405);
  }
}

function toReview(row: PublicReviewRow) {
  return {
    id: row.id,
    productSlug: row.product_slug,
    displayName: row.display_name,
    rating: row.rating,
    title: row.title,
    body: row.body,
    isVerifiedPurchase: row.is_verified_purchase,
    createdAt: row.created_at,
  };
}

export async function createCustomerReview(raw: unknown) {
  assertReviewSubmissionRequest();
  const input: CustomerReviewInput = customerReviewSchema.parse(raw);
  const { products } = await getPublicCatalogData();
  if (!products.some((product) => product.slug === input.productSlug)) {
    throw new CustomerReviewError("Choose an award from the current collection.");
  }

  const phoneDigits = input.phone.replace(/\D/g, "");
  const email = input.email.toLocaleLowerCase();
  const sql = await getSql();
  const [recent] = await sql.query<{ total: number }>(
    `SELECT count(*)::int AS total
     FROM store_customer_reviews
     WHERE created_at >= now() - interval '15 minutes'
       AND (
         reviewer_phone_digits = $1
         OR ($2 <> '' AND lower(reviewer_email) = $2)
       )`,
    [phoneDigits, email],
  );
  if ((recent?.total ?? 0) >= 3) {
    throw new CustomerReviewError(
      "A few reviews were recently sent with these contact details. Please try again later.",
      429,
    );
  }

  const [matchingOrder] = await sql.query<{ id: string }>(
    `SELECT o.id
     FROM store_orders o
     WHERE o.payment_status = 'success'
       AND o.paid_at IS NOT NULL
       AND o.amount_paid_kes > 0
       AND (
         regexp_replace(COALESCE(o.contact->>'phone', ''), '\\D', '', 'g') = $1
         OR ($2 <> '' AND lower(COALESCE(o.contact->>'email', '')) = $2)
       )
       AND EXISTS (
         SELECT 1
         FROM jsonb_array_elements(o.lines) AS line
         WHERE line->>'slug' = $3
       )
     LIMIT 1`,
    [phoneDigits, email, input.productSlug],
  );

  const id = `RV-${randomUUID()}`;
  const inserted = await sql.query<{ id: string }>(
    `INSERT INTO store_customer_reviews (
       id, product_slug, display_name, reviewer_phone, reviewer_phone_digits,
       reviewer_email, rating, title, body, is_verified_purchase
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      id,
      input.productSlug,
      input.displayName,
      input.phone,
      phoneDigits,
      email,
      input.rating,
      input.title,
      input.body,
      Boolean(matchingOrder),
    ],
  );
  if (!inserted[0]) {
    throw new CustomerReviewError("Your review could not be saved. Please try again.", 500);
  }
  return { id: inserted[0].id, status: "pending" as const };
}

export async function listApprovedCustomerReviews(raw: unknown = {}) {
  const input = customerReviewListSchema.parse(raw);
  const { products } = await getPublicCatalogData();
  if (input.productSlug && !products.some((product) => product.slug === input.productSlug))
    return [];
  const sql = await getSql();
  const rows = await sql.query<PublicReviewRow>(
    `SELECT id, product_slug, display_name, rating, title, body,
       is_verified_purchase, created_at::text AS created_at
     FROM store_customer_reviews
     WHERE status = 'approved'
       AND NOT is_archived
       AND ($1 = '' OR product_slug = $1)
     ORDER BY created_at DESC, id DESC
     LIMIT 100`,
    [input.productSlug ?? ""],
  );
  return rows.map(toReview);
}

export async function listAdminCustomerReviews(raw: unknown, adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const input = adminCustomerReviewListSchema.parse(raw);
  const sql = await getSql();
  const rows = await sql.query<AdminReviewRow>(
    `SELECT id, product_slug, display_name, rating, title, body, status,
       is_verified_purchase, created_at::text AS created_at
     FROM store_customer_reviews
     WHERE NOT is_archived
       AND ($1 = 'all' OR status = $1)
     ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
       created_at DESC, id DESC
     LIMIT 200`,
    [input.status],
  );
  return rows.map((row) => ({ ...toReview(row), status: row.status }));
}

export async function moderateAdminCustomerReview(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
  const input = moderateCustomerReviewSchema.parse(raw);
  const sql = await getSql();
  const updated = await sql.query<{ review_id: string }>(
    `WITH current_review AS (
       SELECT id, status
       FROM store_customer_reviews
       WHERE id = $1
     ),
     updated_review AS (
       UPDATE store_customer_reviews AS review
       SET status = $2, updated_at = now()
       FROM current_review
       WHERE review.id = current_review.id
         AND review.status = current_review.status
         AND current_review.status <> $2
       RETURNING review.id, current_review.status AS from_status, review.status AS to_status
     )
     INSERT INTO store_customer_review_moderation_events (
       review_id, admin_email, from_status, to_status, note
     )
     SELECT id, $3, from_status, to_status, $4
     FROM updated_review
     RETURNING review_id`,
    [input.reviewId, input.status, actorLabel, input.note],
  );
  if (!updated[0]) {
    const [existing] = await sql.query<{ status: CustomerReviewStatus }>(
      "SELECT status FROM store_customer_reviews WHERE id = $1",
      [input.reviewId],
    );
    if (!existing) throw new CustomerReviewError("Customer review not found.", 404);
    throw new CustomerReviewError("This review already has that status. Refresh the list.", 409);
  }
  return { reviewId: updated[0].review_id, status: input.status };
}

export async function deleteAdminCustomerReview(raw: unknown, adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const input = deleteCustomerReviewSchema.parse(raw);
  const sql = await getSql();
  const [hasEvents] = await sql.query<{ id: number }>(
    `SELECT id FROM store_customer_review_moderation_events WHERE review_id = $1 LIMIT 1`,
    [input.reviewId],
  );
  if (hasEvents) {
    await sql.query(
      `UPDATE store_customer_reviews SET is_archived = TRUE, updated_at = now() WHERE id = $1`,
      [input.reviewId],
    );
  } else {
    await sql.query(`DELETE FROM store_customer_reviews WHERE id = $1`, [input.reviewId]);
  }
  return { deleted: input.reviewId };
}
