import { randomUUID } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { assertSameSiteRequest } from "@/lib/auth/isolation.server";
import { getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import { isAdminEmail } from "@/lib/payments/core";
import {
  nextQuoteStatuses,
  quoteRequestSchema,
  quoteStatusSchema,
  type QuoteRequestInput,
} from "./input";

type QuoteRequestRow = QuoteRequestInput & {
  id: string;
  status: "new" | "contacted" | "quoted" | "won" | "closed";
  created_at: string;
  updated_at: string;
  events: {
    eventType: string;
    actor: string;
    details: { from?: string; to?: string; admin_email?: string };
    createdAt: string;
  }[];
};

export class QuoteRequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "QuoteRequestError";
    this.status = status;
  }
}

function assertAdminEmail(adminEmail: string) {
  if (!isAdminEmail(adminEmail, env("ADMIN_EMAILS") ?? "")) {
    throw new QuoteRequestError("You are not allowed to manage quote requests.", 403);
  }
}

function assertQuoteSubmissionRequest() {
  assertSameSiteRequest();
  const request = getRequest();
  if (request && request.method !== "POST") {
    throw new QuoteRequestError("Quote requests must be submitted securely.", 405);
  }
}

export async function createQuoteRequest(raw: unknown) {
  assertQuoteSubmissionRequest();
  const input = quoteRequestSchema.parse(raw);
  const normalizedPhone = input.phone.replace(/\D/g, "");
  const normalizedEmail = input.email.toLocaleLowerCase();
  const sql = await getSql();
  const [recent] = await sql.query<{ total: number }>(
    `SELECT count(*)::int AS total
     FROM store_quote_requests
     WHERE created_at >= now() - interval '15 minutes'
       AND (
         regexp_replace(phone, '\\D', '', 'g') = $1
         OR ($2 <> '' AND lower(email) = $2)
       )`,
    [normalizedPhone, normalizedEmail],
  );
  if ((recent?.total ?? 0) >= 3) {
    throw new QuoteRequestError(
      "Several requests were recently saved with these contact details. Please try again later.",
      429,
    );
  }

  const id = `QT-${randomUUID()}`;
  const inserted = await sql.query<{ id: string }>(
    `WITH new_quote AS (
       INSERT INTO store_quote_requests (
         id, organisation, name, phone, email, quantity, event_date,
         budget, interest, message, context
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id
     )
     INSERT INTO store_quote_events (quote_id, event_type, actor, details)
     SELECT id, 'request_received', 'customer', '{}'::jsonb
     FROM new_quote
     RETURNING quote_id AS id`,
    [
      id,
      input.organisation,
      input.name,
      input.phone,
      normalizedEmail,
      input.quantity,
      input.eventDate,
      input.budget,
      input.interest,
      input.message,
      input.context,
    ],
  );
  if (!inserted[0]) {
    throw new QuoteRequestError("Your quote request could not be saved. Please try again.", 500);
  }
  return { id: inserted[0].id };
}

export async function getAdminQuoteRequests(adminEmail: string) {
  assertAdminEmail(adminEmail);
  const sql = await getSql();
  return sql.query<QuoteRequestRow>(
    `SELECT
       q.id, q.organisation, q.name, q.phone, q.email, q.quantity, q.event_date AS "eventDate",
       q.budget, q.interest, q.message, q.context, q.status,
       q.created_at::text AS created_at, q.updated_at::text AS updated_at,
       COALESCE((
         SELECT json_agg(json_build_object(
           'eventType', e.event_type, 'actor', e.actor,
           'details', e.details, 'createdAt', e.created_at
         ) ORDER BY e.created_at)
         FROM store_quote_events e WHERE e.quote_id = q.id
       ), '[]'::json) AS events
     FROM store_quote_requests q
     ORDER BY CASE q.status
       WHEN 'new' THEN 0
       WHEN 'contacted' THEN 1
       WHEN 'quoted' THEN 2
       WHEN 'won' THEN 3
       ELSE 4
     END, q.created_at DESC
     LIMIT 200`,
  );
}

export async function updateAdminQuoteStatus(raw: unknown, adminEmail: string) {
  assertAdminEmail(adminEmail);
  const input = quoteStatusSchema.parse(raw);
  const sql = await getSql();
  const [quote] = await sql.query<{ status: keyof typeof nextQuoteStatuses }>(
    "SELECT status FROM store_quote_requests WHERE id = $1",
    [input.quoteId],
  );
  if (!quote) throw new QuoteRequestError("Quote request not found.", 404);
  if (!nextQuoteStatuses[quote.status]?.includes(input.status)) {
    throw new QuoteRequestError("That quote status change is not allowed.", 409);
  }
  const updated = await sql.query<{ quote_id: string }>(
    `WITH updated_quote AS (
       UPDATE store_quote_requests
       SET status = $2, updated_at = now()
       WHERE id = $1 AND status = $3
       RETURNING id
     )
     INSERT INTO store_quote_events (quote_id, event_type, actor, details)
     SELECT id, 'status_changed', 'admin',
       jsonb_build_object('from', $3, 'to', $2, 'admin_email', $4)
     FROM updated_quote
     RETURNING quote_id`,
    [input.quoteId, input.status, quote.status, adminEmail.toLowerCase()],
  );
  if (!updated[0]) {
    throw new QuoteRequestError("This quote was updated by someone else. Refresh and try again.", 409);
  }
  return { status: input.status };
}
