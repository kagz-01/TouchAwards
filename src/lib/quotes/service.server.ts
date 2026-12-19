import { randomUUID } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { assertSameSiteRequest } from "@/lib/auth/isolation.server";
import { getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import {
  nextQuoteStatuses,
  quoteMetaSchema,
  quoteOfferSchema,
  quoteRequestSchema,
  quoteStatusSchema,
  type QuoteRequestInput,
} from "./input";

type QuoteRequestRow = QuoteRequestInput & {
  id: string;
  status: "new" | "contacted" | "quoted" | "won" | "closed";
  assignee: string;
  internalNotes: string;
  created_at: string;
  updated_at: string;
  events: {
    eventType: string;
    actor: string;
    details: { from?: string; to?: string; admin_email?: string };
    createdAt: string;
  }[];
  offers: {
    id: string;
    totalKes: number;
    notes: string;
    validUntil: string | null;
    createdBy: string;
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

function assertAdminEmail(adminActor: AdminActor): string {
  const actor = authorizeAdminActor(adminActor);
  if (!actor) {
    throw new QuoteRequestError("You are not allowed to manage quote requests.", 403);
  }
  return actor;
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

  void notifyAdminOfQuote({
    id: inserted[0].id,
    organisation: input.organisation,
    name: input.name,
    phone: input.phone,
    email: normalizedEmail,
    quantity: input.quantity,
    budget: input.budget,
    interest: input.interest,
    eventDate: input.eventDate,
    message: input.message,
  });

  return { id: inserted[0].id };
}

async function notifyAdminOfQuote(quote: {
  id: string;
  organisation: string;
  name: string;
  phone: string;
  email: string;
  quantity: string;
  budget: string;
  interest: string;
  eventDate: string;
  message: string;
}) {
  const admins = (env("ADMIN_EMAILS") ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const apiKey = (env("RESEND_API_KEY") ?? "").trim();
  const from = (env("RESEND_FROM_EMAIL") ?? "").trim();
  if (!admins.length || !apiKey || !from) return;

  const text = [
    `New TouchAwards Bulk / LPO Quote Request (${quote.id})`,
    ``,
    `Organisation: ${quote.organisation || "Individual"}`,
    `Contact: ${quote.name}`,
    `Phone: ${quote.phone}`,
    `Email: ${quote.email || "—"}`,
    `Quantity: ${quote.quantity || "—"}`,
    `Budget: ${quote.budget || "—"}`,
    `Event date: ${quote.eventDate || "—"}`,
    `Interest: ${quote.interest || "—"}`,
    ``,
    quote.message ? `Notes: ${quote.message}` : "",
    ``,
    `Open TouchAwards Desk → Quote requests to send an offer.`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        "idempotency-key": `touchawards-quote-${quote.id}`,
      },
      body: JSON.stringify({
        from,
        to: admins,
        subject: `New Bulk Quote · ${quote.organisation || quote.name} (${quote.quantity || "RFQ"})`,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    console.error("[quotes] Admin quote alarm email failed:", err);
  }
}

export async function getAdminQuoteRequests(adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const sql = await getSql();
  return sql.query<QuoteRequestRow>(
    `SELECT
       q.id, q.organisation, q.name, q.phone, q.email, q.quantity, q.event_date AS "eventDate",
       q.budget, q.interest, q.message, q.context, q.status,
       COALESCE(q.assignee, '') AS assignee,
       COALESCE(q.internal_notes, '') AS "internalNotes",
       q.created_at::text AS created_at, q.updated_at::text AS updated_at,
       COALESCE((
         SELECT json_agg(json_build_object(
           'eventType', e.event_type, 'actor', e.actor,
           'details', e.details, 'createdAt', e.created_at
         ) ORDER BY e.created_at)
         FROM store_quote_events e WHERE e.quote_id = q.id
       ), '[]'::json) AS events,
       COALESCE((
         SELECT json_agg(json_build_object(
           'id', o.id, 'totalKes', o.total_kes, 'notes', o.notes,
           'validUntil', o.valid_until, 'createdBy', o.created_by,
           'createdAt', o.created_at
         ) ORDER BY o.created_at, o.id)
         FROM store_quote_offers o WHERE o.quote_id = q.id
       ), '[]'::json) AS offers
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

export async function updateAdminQuoteStatus(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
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
  if (input.status === "quoted") {
    const [offer] = await sql.query<{ id: string }>(
      "SELECT id FROM store_quote_offers WHERE quote_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1",
      [input.quoteId],
    );
    if (!offer) {
      throw new QuoteRequestError(
        "Prepare a priced offer before marking this request quoted.",
        409,
      );
    }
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
       jsonb_build_object('from', $3::text, 'to', $2::text, 'admin_email', $4::text)
     FROM updated_quote
     RETURNING quote_id`,
    [input.quoteId, input.status, quote.status, actorLabel],
  );
  if (!updated[0]) {
    throw new QuoteRequestError(
      "This quote was updated by someone else. Refresh and try again.",
      409,
    );
  }
  return { status: input.status };
}

export async function saveAdminQuoteOffer(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
  const input = quoteOfferSchema.parse(raw);
  const sql = await getSql();
  const [quote] = await sql.query<{ status: keyof typeof nextQuoteStatuses }>(
    "SELECT status FROM store_quote_requests WHERE id = $1",
    [input.quoteId],
  );
  if (!quote) throw new QuoteRequestError("Quote request not found.", 404);
  if (quote.status === "won" || quote.status === "closed") {
    throw new QuoteRequestError("Closed quote requests cannot receive a new offer.", 409);
  }

  const offerId = `QO-${randomUUID()}`;
  const inserted = await sql.query<{ id: string }>(
    `WITH new_offer AS (
       INSERT INTO store_quote_offers (
         id, quote_id, total_kes, notes, valid_until, created_by
       )
       VALUES ($1, $2, $3, $4, NULLIF($5, '')::date, $6)
       RETURNING id, quote_id, total_kes, valid_until
     ),
     new_event AS (
       INSERT INTO store_quote_events (quote_id, event_type, actor, details)
       SELECT quote_id, 'quote_offer_prepared', 'admin',
         jsonb_build_object(
           'offer_id', id, 'total_kes', total_kes, 'valid_until', valid_until,
           'admin_email', $6
         )
       FROM new_offer
       RETURNING quote_id
     )
     SELECT new_offer.id
     FROM new_offer
     JOIN new_event USING (quote_id)`,
    [offerId, input.quoteId, input.totalKes, input.notes, input.validUntil, actorLabel],
  );
  if (!inserted[0]) {
    throw new QuoteRequestError("The quote offer could not be saved. Please try again.", 500);
  }
  return { offerId: inserted[0].id };
}

export async function updateAdminQuoteMeta(raw: unknown, adminActor: AdminActor) {
  const actorLabel = assertAdminEmail(adminActor);
  const input = quoteMetaSchema.parse(raw);
  const sql = await getSql();
  const [updated] = await sql.query<{ id: string }>(
    `WITH upd AS (
       UPDATE store_quote_requests
       SET assignee = $2, internal_notes = $3, updated_at = now()
       WHERE id = $1
       RETURNING id
     )
     INSERT INTO store_quote_events (quote_id, event_type, actor, details)
     SELECT id, 'internal_notes_saved', 'admin',
       jsonb_build_object('assignee', $2::text, 'admin_email', $4::text)
     FROM upd
     RETURNING quote_id AS id`,
    [input.quoteId, input.assignee, input.internalNotes, actorLabel],
  );
  if (!updated) throw new QuoteRequestError("Quote request not found.", 404);
  return { quoteId: updated.id };
}
