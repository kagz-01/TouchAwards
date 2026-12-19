import { randomBytes, randomUUID } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { getPublicCatalogData } from "@/lib/catalog/service.server";
import { getProduct } from "@/lib/catalog";
import { dbSource, getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import { effectiveQty, priceCart, priceCheckoutTotals } from "@/lib/pricing";
import { readyDate } from "@/lib/utils";
import type { CartLine, Order, OrderContact, OrderStatus } from "@/lib/store";
import { assertSameSiteRequest } from "@/lib/auth/isolation.server";
import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { buildPaystackMetadata, toMinorUnits, verifyPaystackSignature } from "./core";
import {
  adminConciergeOfferSchema,
  adminCustomerNoteSchema,
  adminOrderLookupSchema,
  adminOrderListSchema,
  adminPreDispatchPhotoSchema,
  adminReconcileSchema,
  adminReversalSchema,
  adminStatusSchema,
  checkoutInputSchema,
  customerOrderLookupSchema,
  customerResolveActionSchema,
  paymentReferenceSchema,
  proofDecisionSchema,
  type CheckoutInput,
} from "./input";

type PaystackTransaction = {
  id?: number | string;
  reference?: string;
  status?: string;
  amount?: number;
  currency?: string;
  channel?: string;
  paid_at?: string | null;
};

type PaystackResponse<T> = {
  status?: boolean;
  message?: string;
  data?: T;
};

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

type AdminPaymentRow = {
  id: string;
  contact: OrderContact;
  lines: CartLine[];
  subtotal_kes: number;
  discount_kes: number;
  total_kes: number;
  amount_due_kes: number;
  amount_paid_kes: number;
  delivery_fee_kes: number;
  delivery_slot_name: string;
  currency: "KES";
  payment_status: "initializing" | "pending" | "success" | "failed";
  fulfillment_status: OrderStatus | "awaiting_payment" | "cancelled" | "refunded";
  proof_note: string;
  pre_dispatch_photo_url: string;
  refund_status: string;
  refund_message: string;
  created_at: string;
  paid_at: string | null;
  payment_reference: string;
  provider_transaction_id: string | null;
  channel: string | null;
  provider_status: string | null;
  transaction_status: string;
  events: {
    eventType: string;
    actor: string;
    details: JsonValue;
    createdAt: string;
  }[];
  notifications: {
    recipient: string;
    status: string;
    attempts: number;
    lastError: string | null;
    sentAt: string | null;
  }[];
};

type StoredOrder = {
  id: string;
  payment_reference: string;
  contact: OrderContact;
  lines: CartLine[];
  subtotal_kes: number;
  discount_kes: number;
  total_kes: number;
  amount_due_kes: number;
  amount_paid_kes: number;
  payment_status: "initializing" | "pending" | "success" | "failed";
  fulfillment_status: OrderStatus | "awaiting_payment" | "cancelled" | "refunded";
  proof_note: string;
  pre_dispatch_photo_url?: string;
  created_at: string;
  paid_at: string | null;
  payment_channel: string | null;
  provider_transaction_id: string | null;
};

export class PaymentError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "PaymentError";
    this.status = status;
  }
}

function assertPaymentConfiguration() {
  if (dbSource !== "neon") {
    throw new PaymentError("Order storage is not configured for secure checkout yet.", 503);
  }
  const secret = env("PAYSTACK_SECRET_KEY");
  if (!secret) {
    throw new PaymentError(
      "Secure online payment is not set up yet. Please contact TouchAwards to arrange payment.",
      503,
    );
  }
  const callbackBase = env("PAYSTACK_CALLBACK_URL") ?? env("BETTER_AUTH_URL");
  if (!callbackBase) {
    throw new PaymentError("Payment return address is not configured.", 503);
  }
  let callbackOrigin: URL;
  try {
    callbackOrigin = new URL(callbackBase);
  } catch {
    throw new PaymentError("Payment return address is not valid.", 503);
  }
  if (
    callbackOrigin.protocol !== "https:" &&
    callbackOrigin.hostname !== "localhost" &&
    callbackOrigin.hostname !== "127.0.0.1"
  ) {
    throw new PaymentError("Payment return address must use HTTPS.", 503);
  }
  return {
    secret,
    callbackUrl: new URL("/payment/return", callbackOrigin).toString(),
  };
}

function requireSameSiteRequest() {
  const request = getRequest();
  if (!request) return;
  assertSameSiteRequest();
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    throw new PaymentError(
      "This checkout request was blocked. Reload the page and try again.",
      403,
    );
  }
  if (request.method !== "POST") {
    throw new PaymentError("Checkout must be submitted securely.", 405);
  }
}

function safeLines(
  input: CheckoutInput,
  products: Awaited<ReturnType<typeof getPublicCatalogData>>["products"],
): CartLine[] {
  return input.lines.map((line) => {
    const product = getProduct(line.slug, products);
    if (!product) throw new PaymentError(`Award "${line.slug}" is no longer available.`);
    if (!product.sized && line.sizeId) {
      throw new PaymentError(`${product.name} does not have size options.`);
    }
    const sizeId = product.sized ? (line.sizeId ?? "classic") : undefined;
    if (sizeId && !["compact", "classic", "statement"].includes(sizeId)) {
      throw new PaymentError(`Choose a valid size for ${product.name}.`);
    }
    if (line.addons.some((id) => !["box", "card", "ribbon"].includes(id))) {
      throw new PaymentError("One of the selected extras is no longer available.");
    }
    return {
      ...line,
      sizeId,
      engraving: {
        lines: line.engraving.lines,
        font: line.engraving.font,
        logoScale: line.engraving.logoScale ?? 1,
        brandingMethod: line.engraving.brandingMethod,
        ...(line.engraving.customPreviewUrl
          ? { customPreviewUrl: line.engraving.customPreviewUrl }
          : {}),
        ...(line.engraving.customSummary ? { customSummary: line.engraving.customSummary } : {}),
        ...(line.engraving.customizationPayload
          ? { customizationPayload: line.engraving.customizationPayload }
          : {}),
      },
    };
  });
}

function customerOrder(order: StoredOrder): Order {
  return {
    id: order.id,
    createdAt: order.created_at,
    lines: order.lines,
    contact: order.contact,
    pay: "paystack",
    payDetail: order.payment_channel
      ? `Paystack · ${order.payment_channel}`
      : "Paystack payment confirmed",
    total: order.total_kes,
    dueNow: order.amount_due_kes,
    status:
      order.fulfillment_status === "awaiting_payment" ||
      order.fulfillment_status === "cancelled" ||
      order.fulfillment_status === "refunded"
        ? "received"
        : order.fulfillment_status,
    proofNote: order.proof_note,
    ...(order.pre_dispatch_photo_url ? { preDispatchPhotoUrl: order.pre_dispatch_photo_url } : {}),
    paymentReference: order.payment_reference,
    paymentStatus: order.payment_status,
  };
}

function assertPaystackCheckoutUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new PaymentError("Paystack did not return a valid secure checkout link.", 502);
  }
  if (
    url.protocol !== "https:" ||
    (url.hostname !== "paystack.com" && !url.hostname.endsWith(".paystack.com"))
  ) {
    throw new PaymentError("Paystack returned an unexpected checkout address.", 502);
  }
  return url.toString();
}

export async function startPaystackCheckout(raw: unknown) {
  requireSameSiteRequest();
  const input = checkoutInputSchema.parse(raw);
  const { secret, callbackUrl } = assertPaymentConfiguration();
  const { products } = await getPublicCatalogData();
  const lines = safeLines(input, products);
  const code = input.code.trim().toUpperCase();
  const {
    sub,
    discount,
    total: goodsTotal,
    dueNow: goodsDueNow,
    slowest,
  } = priceCart(lines, code, products);
  if (code && !discount) {
    throw new PaymentError("That discount code is not active. Remove it before continuing.");
  }
  const contact = { ...input.contact, name: input.contact.name.trim() };
  const sql = await getSql();
  let deliverySlot: {
    id: string;
    name: string;
    extra_fee_kes: number;
  } | null = null;
  if (contact.place !== "pickup") {
    if (!input.deliverySlotId) {
      throw new PaymentError("Choose an available delivery window.");
    }
    const [availableSlot] = await sql.query<{
      id: string;
      name: string;
      extra_fee_kes: number;
    }>(
      `SELECT id, name, extra_fee_kes
       FROM store_delivery_slots
       WHERE id = $1 AND is_active AND places @> ARRAY[$2]::text[]`,
      [input.deliverySlotId, contact.place],
    );
    if (!availableSlot) {
      throw new PaymentError(
        "That delivery window is no longer available for this destination. Choose another.",
        409,
      );
    }
    deliverySlot = availableSlot;
  }
  const deliveryFeeKes = deliverySlot?.extra_fee_kes ?? 0;
  const { total, dueNow } = priceCheckoutTotals(
    { total: goodsTotal, dueNow: goodsDueNow },
    deliveryFeeKes,
  );
  if (total <= 0 || dueNow <= 0) {
    throw new PaymentError("This order does not have a payable total.");
  }
  const eventDate = contact.eventDate ? new Date(`${contact.eventDate}T12:00:00`) : null;
  if (
    eventDate &&
    (Number.isNaN(eventDate.getTime()) ||
      eventDate.toISOString().slice(0, 10) !== contact.eventDate)
  ) {
    throw new PaymentError("Enter a valid event date.");
  }
  const estimatedReady = readyDate(slowest || 2, contact.place);
  if (eventDate && eventDate < estimatedReady && !input.acknowledgedTiming) {
    throw new PaymentError("Confirm the delivery timing warning before continuing to payment.");
  }

  const id = randomUUID();
  const reference = `TA-${randomUUID()}`;
  const paymentId = randomUUID();
  const safeLineData = lines.map((line) => ({
    ...line,
    engraving: { ...line.engraving, logo: undefined },
  }));
  await sql.query(
    `WITH new_order AS (
       INSERT INTO store_orders (
         id, payment_reference, contact, lines, subtotal_kes, discount_kes,
         total_kes, amount_due_kes, discount_code, delivery_slot_id,
         delivery_slot_name, delivery_fee_kes
       ) VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id
     ),
     new_payment AS (
       INSERT INTO store_payments (id, order_id, reference, amount_kes)
       SELECT $13, id, $2, $8 FROM new_order
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details)
     SELECT id, 'order_created', 'customer',
       jsonb_build_object(
         'payment_reference', $2,
         'amount_due_kes', $8,
         'delivery_slot_id', $10,
         'delivery_slot_name', $11,
         'delivery_fee_kes', $12,
         'currency', 'KES'
       )
     FROM new_order`,
    [
      id,
      reference,
      JSON.stringify(contact),
      JSON.stringify(safeLineData),
      sub,
      discount,
      total,
      dueNow,
      code,
      deliverySlot?.id ?? null,
      deliverySlot?.name ?? "",
      deliveryFeeKes,
      paymentId,
    ],
  );

  let providerResponded = false;
  let providerAccepted = false;
  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        authorization: `Bearer ${secret}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: contact.email,
        amount: toMinorUnits(dueNow),
        currency: "KES",
        reference,
        callback_url: callbackUrl,
        metadata: buildPaystackMetadata({
          orderId: id,
          amountDueKes: dueNow,
          deliverySlotName: deliverySlot?.name ?? null,
          deliveryFeeKes: deliveryFeeKes,
          orderTotalKes: total,
          itemCount: lines.reduce(
            (count, line) => count + Math.max(line.qty, line.names.length),
            0,
          ),
          company: contact.company,
          eventDate: contact.eventDate,
        }),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    providerResponded = true;
    const result = (await response.json()) as PaystackResponse<{
      authorization_url?: string;
      reference?: string;
    }>;
    if (!response.ok || result.status !== true || !result.data?.authorization_url) {
      throw new PaymentError("Paystack did not accept this payment request.", 502);
    }
    if (result.data.reference !== reference) {
      throw new PaymentError("Paystack returned a different payment reference.", 502);
    }
    const authorizationUrl = assertPaystackCheckoutUrl(result.data.authorization_url);
    providerAccepted = true;
    await sql.query(
      `WITH updated_payment AS (
         UPDATE store_payments
         SET status = CASE WHEN status = 'initializing' THEN 'pending' ELSE status END,
             updated_at = now()
         WHERE reference = $1
         RETURNING order_id, status
       ),
       updated_order AS (
         UPDATE store_orders
         SET payment_status = updated_payment.status, updated_at = now()
         FROM updated_payment
         WHERE id = updated_payment.order_id AND id = $2
         RETURNING id
       )
       INSERT INTO store_order_events (order_id, event_type, actor, details)
       SELECT id, 'payment_initialized', 'paystack', jsonb_build_object('reference', $1)
       FROM updated_order`,
      [reference, id],
    );
    return { orderId: id, reference, authorizationUrl };
  } catch (error) {
    if (!providerAccepted) {
      const state = providerResponded ? "failed" : "pending";
      const eventType = providerResponded
        ? "payment_initialization_failed"
        : "payment_initialization_unknown";
      await sql.query(
        `WITH updated_payment AS (
           UPDATE store_payments
           SET status = CASE WHEN status = 'success' THEN 'success' ELSE $2 END,
               updated_at = now()
           WHERE reference = $1
           RETURNING order_id, status
         ),
         updated_order AS (
           UPDATE store_orders
           SET payment_status = updated_payment.status, updated_at = now()
           FROM updated_payment
           WHERE id = updated_payment.order_id AND id = $3
           RETURNING id
         )
         INSERT INTO store_order_events (order_id, event_type, actor, details)
         SELECT id, $4, 'paystack', jsonb_build_object('reference', $1)
         FROM updated_order`,
        [reference, state, id, eventType],
      );
    }
    console.error("[payments] Paystack initialization failed", {
      orderId: id,
      error: error instanceof Error ? error.message : "unknown error",
    });
    throw new PaymentError(
      providerAccepted
        ? `Paystack created checkout, but we couldn't update the order record. Don't pay again; contact TouchAwards with reference ${reference}.`
        : providerResponded
          ? "We couldn't open Paystack just now. Your order is saved; please try again or contact TouchAwards if the issue continues."
          : `We couldn't confirm whether Paystack opened checkout. Keep reference ${reference} and contact TouchAwards before trying again.`,
      502,
    );
  }
}

async function verifyPaystackTransaction(reference: string, secret: string) {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(15_000),
    },
  );
  const result = (await response.json()) as PaystackResponse<PaystackTransaction>;
  if (!response.ok || result.status !== true || !result.data) {
    throw new PaymentError(
      response.status === 404
        ? "Paystack has not recorded a transaction for this reference yet."
        : "We couldn't confirm this payment yet. Please refresh to try again.",
      response.status === 404 ? 404 : 502,
    );
  }
  return result.data;
}

async function sendAdminNotifications(paymentId: string, orderId: string) {
  const sql = await getSql();
  const admins = (env("ADMIN_EMAILS") ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!admins.length) {
    console.error(
      "[payments] ADMIN_EMAILS is not configured; payment is recorded without email delivery.",
    );
    return;
  }

  const apiKey = env("RESEND_API_KEY");
  const from = env("RESEND_FROM_EMAIL");
  const [order] = await sql.query<{
    id: string;
    contact: OrderContact;
    total_kes: number;
    amount_due_kes: number;
    delivery_slot_name: string;
    delivery_fee_kes: number;
    payment_reference: string;
  }>(
    `SELECT id, contact, total_kes, amount_due_kes, delivery_slot_name,
            delivery_fee_kes, payment_reference
     FROM store_orders WHERE id = $1`,
    [orderId],
  );
  if (!order) throw new Error("Paid order disappeared before notification.");

  for (const recipient of admins) {
    if (!apiKey || !from) {
      await sql.query(
        `INSERT INTO store_payment_notifications (payment_id, recipient, status, last_error)
         VALUES ($1, $2, 'needs_configuration', 'Configure RESEND_API_KEY and RESEND_FROM_EMAIL.')
         ON CONFLICT (payment_id, recipient) DO UPDATE
           SET status = CASE WHEN store_payment_notifications.status = 'sent'
             THEN 'sent' ELSE 'needs_configuration' END,
               last_error = CASE WHEN store_payment_notifications.status = 'sent'
                 THEN store_payment_notifications.last_error
                 ELSE 'Configure RESEND_API_KEY and RESEND_FROM_EMAIL.' END,
               updated_at = now()`,
        [paymentId, recipient],
      );
      continue;
    }

    let [notice] = await sql.query<{ id: number }>(
      `INSERT INTO store_payment_notifications (payment_id, recipient, status)
       VALUES ($1, $2, 'pending')
       ON CONFLICT (payment_id, recipient) DO NOTHING
       RETURNING id`,
      [paymentId, recipient],
    );
    if (!notice) {
      [notice] = await sql.query<{ id: number }>(
        `UPDATE store_payment_notifications
         SET status = 'pending', last_error = NULL, updated_at = now()
         WHERE payment_id = $1 AND recipient = $2
           AND (
             status IN ('failed', 'needs_configuration') OR
             (status = 'pending' AND updated_at < now() - interval '10 minutes')
           )
         RETURNING id`,
        [paymentId, recipient],
      );
    }
    if (!notice) continue;

    const message = [
      `A TouchAwards payment has been confirmed.`,
      ``,
      `Order: ${order.id}`,
      `Customer: ${order.contact.name}`,
      `Email: ${order.contact.email}`,
      `Phone: ${order.contact.phone}`,
      `Order total: KSh ${order.total_kes.toLocaleString("en-KE")}`,
      `Paid now: KSh ${order.amount_due_kes.toLocaleString("en-KE")}`,
      ...(order.delivery_slot_name
        ? [
            `Delivery window: ${order.delivery_slot_name}`,
            `Delivery fee: KSh ${order.delivery_fee_kes.toLocaleString("en-KE")}`,
          ]
        : []),
      `Paystack reference: ${order.payment_reference}`,
      ``,
      `Review this order in the TouchAwards admin dashboard.`,
    ].join("\n");
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
          "idempotency-key": `touchawards-payment-${notice.id}`,
        },
        body: JSON.stringify({
          from,
          to: [recipient],
          subject: `TouchAwards payment confirmed · ${order.id}`,
          text: message,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`Email delivery returned HTTP ${response.status}.`);
      await sql.query(
        `UPDATE store_payment_notifications
         SET status = 'sent', attempts = attempts + 1, last_error = NULL,
             sent_at = now(), updated_at = now()
         WHERE id = $1`,
        [notice.id],
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Email delivery failed.";
      await sql.query(
        `UPDATE store_payment_notifications
         SET status = 'failed', attempts = attempts + 1, last_error = $2, updated_at = now()
         WHERE id = $1`,
        [notice.id, message.slice(0, 300)],
      );
      console.error("[payments] Admin notification email failed", {
        orderId,
        recipient,
        error: message,
      });
    }
  }
}

async function persistVerifiedTransaction(reference: string, transaction: PaystackTransaction) {
  if (transaction.reference !== reference) {
    throw new PaymentError("The payment reference does not match.", 409);
  }
  const sql = await getSql();
  const [payment] = await sql.query<{
    id: string;
    order_id: string;
    amount_kes: number;
  }>(`SELECT id, order_id, amount_kes FROM store_payments WHERE reference = $1`, [reference]);
  if (!payment) throw new PaymentError("This payment reference is not recognized.", 404);
  if (transaction.currency !== "KES" || transaction.amount !== toMinorUnits(payment.amount_kes)) {
    await sql.query(
      `INSERT INTO store_order_events (order_id, event_type, actor, details, source_event_key)
       VALUES ($1, 'payment_amount_mismatch', 'paystack', $2::jsonb, $3)
       ON CONFLICT (source_event_key) DO NOTHING`,
      [
        payment.order_id,
        JSON.stringify({
          reference,
          currency: transaction.currency ?? null,
          amount_minor: transaction.amount ?? null,
        }),
        `paystack:mismatch:${transaction.id ?? reference}`,
      ],
    );
    throw new PaymentError(
      "The payment amount did not match this order. Contact TouchAwards.",
      409,
    );
  }

  const providerId = String(transaction.id ?? reference);
  const status =
    transaction.status === "success"
      ? "success"
      : transaction.status === "failed" || transaction.status === "abandoned"
        ? "failed"
        : "pending";
  const paidAt = status === "success" ? (transaction.paid_at ?? new Date().toISOString()) : null;
  await sql.query(
    `WITH updated_payment AS (
       UPDATE store_payments
       SET status = CASE WHEN status = 'success' THEN 'success' ELSE $2 END,
           provider_transaction_id = $3, channel = $4,
           provider_status = $5,
           paid_at = CASE WHEN status = 'success' THEN paid_at ELSE $6 END,
           updated_at = now()
       WHERE reference = $1
       RETURNING order_id, status
     ),
     updated_order AS (
       UPDATE store_orders
       SET payment_status = updated_payment.status,
           amount_paid_kes = CASE WHEN updated_payment.status = 'success' THEN amount_due_kes ELSE amount_paid_kes END,
           fulfillment_status = CASE WHEN updated_payment.status = 'success' AND fulfillment_status = 'awaiting_payment'
             THEN 'proof' ELSE fulfillment_status END,
           paid_at = CASE
             WHEN updated_payment.status = 'success' THEN COALESCE(paid_at, $6)
             ELSE paid_at
           END,
           updated_at = now()
       FROM updated_payment
       WHERE id = updated_payment.order_id
       RETURNING id, payment_status
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details, source_event_key)
     SELECT id,
            CASE WHEN payment_status = 'success' THEN 'payment_succeeded'
                 WHEN payment_status = 'failed' THEN 'payment_failed'
                 ELSE 'payment_pending' END,
            'paystack', $7::jsonb, $8 FROM updated_order
     ON CONFLICT (source_event_key) DO NOTHING`,
    [
      reference,
      status,
      providerId,
      transaction.channel ?? null,
      transaction.status ?? null,
      paidAt,
      JSON.stringify({
        reference,
        transaction_id: providerId,
        channel: transaction.channel ?? null,
        amount_kes: payment.amount_kes,
        currency: "KES",
      }),
      `paystack:${status}:${providerId}`,
    ],
  );
  if (status === "success") await sendAdminNotifications(payment.id, payment.order_id);
}

export async function confirmPaystackPayment(raw: unknown) {
  requireSameSiteRequest();
  const { reference } = paymentReferenceSchema.parse(raw);
  const { secret } = assertPaymentConfiguration();
  const transaction = await verifyPaystackTransaction(reference, secret);
  await persistVerifiedTransaction(reference, transaction);
  const sql = await getSql();
  const [stored] = await sql.query<StoredOrder>(
    `SELECT o.id, o.payment_reference, o.contact, o.lines, o.subtotal_kes,
            o.discount_kes, o.total_kes, o.amount_due_kes, o.amount_paid_kes,
            o.payment_status, o.fulfillment_status, o.proof_note,
            COALESCE(o.pre_dispatch_photo_url, '') AS pre_dispatch_photo_url,
            o.created_at,
            o.paid_at, p.channel AS payment_channel,
            p.provider_transaction_id
     FROM store_orders o
     JOIN store_payments p ON p.order_id = o.id
     WHERE p.reference = $1`,
    [reference],
  );
  if (!stored) throw new PaymentError("This payment reference is not recognized.", 404);
  return {
    paymentStatus: stored.payment_status,
    amountDueKes: stored.amount_due_kes,
    amountPaidKes: stored.amount_paid_kes,
    order: stored.payment_status === "success" ? customerOrder(stored) : null,
  };
}

export async function receivePaystackWebhook(request: Request) {
  const secret =
    (env("PAYSTACK_WEBHOOK_SECRET") ?? "").trim() || (env("PAYSTACK_SECRET_KEY") ?? "").trim();
  if (!secret) return new Response("Payment webhook is not configured.", { status: 503 });
  const rawBody = await request.text();
  if (rawBody.length > 1_000_000) return new Response("Payload too large.", { status: 413 });
  if (!verifyPaystackSignature(rawBody, request.headers.get("x-paystack-signature"), secret)) {
    return new Response("Invalid signature.", { status: 401 });
  }
  let payload: PaystackResponse<PaystackTransaction> & { event?: string };
  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return new Response("Invalid JSON.", { status: 400 });
  }
  if (!["charge.success", "charge.failed"].includes(payload.event ?? "")) {
    return new Response("Event ignored.", { status: 200 });
  }
  const reference = payload.data?.reference;
  if (!reference || !/^TA-[0-9a-f-]{36}$/i.test(reference)) {
    return new Response("Payment reference missing.", { status: 400 });
  }
  try {
    const apiSecret = env("PAYSTACK_SECRET_KEY");
    if (!apiSecret) return new Response("Payment verification is not configured.", { status: 503 });
    const transaction = await verifyPaystackTransaction(reference, apiSecret);
    await persistVerifiedTransaction(reference, transaction);
    return new Response("Event recorded.", { status: 200 });
  } catch (error) {
    console.error("[payments] Webhook reconciliation failed", {
      reference,
      error: error instanceof Error ? error.message : "unknown error",
    });
    return new Response("Payment reconciliation failed.", { status: 500 });
  }
}

export async function recordCustomerProofDecision(raw: unknown) {
  requireSameSiteRequest();
  const input = proofDecisionSchema.parse(raw);
  const sql = await getSql();
  const [stored] = await sql.query<{ lines: CartLine[] }>(
    `SELECT lines FROM store_orders
     WHERE id = $1 AND payment_reference = $2 AND payment_status = 'success'
       AND fulfillment_status IN ('proof', 'change')`,
    [input.orderId, input.reference],
  );
  if (!stored) {
    throw new PaymentError("This paid order can no longer be changed from the proof page.", 409);
  }
  if (
    input.lines.length !== stored.lines.length ||
    new Set(input.lines.map((line) => line.id)).size !== input.lines.length
  ) {
    throw new PaymentError(
      "The proof items no longer match this order. Refresh and try again.",
      409,
    );
  }
  const requestedById = new Map(input.lines.map((line) => [line.id, line]));
  const safeLines = stored.lines.map((original) => {
    const requested = requestedById.get(original.id);
    if (
      !requested ||
      requested.slug !== original.slug ||
      requested.qty !== original.qty ||
      requested.sizeId !== original.sizeId ||
      requested.addons.join("|") !== original.addons.join("|") ||
      requested.names.length > effectiveQty(original)
    ) {
      throw new PaymentError("Only engraving wording can be changed on a paid order.", 400);
    }
    return {
      ...original,
      names: requested.names,
      engraving: {
        lines: requested.engraving.lines,
        font: requested.engraving.font,
        logoScale: requested.engraving.logoScale ?? original.engraving.logoScale ?? 1,
        brandingMethod: requested.engraving.brandingMethod ?? original.engraving.brandingMethod,
        ...((requested.engraving.customPreviewUrl ?? original.engraving.customPreviewUrl)
          ? {
              customPreviewUrl:
                requested.engraving.customPreviewUrl ?? original.engraving.customPreviewUrl,
            }
          : {}),
        ...((requested.engraving.customSummary ?? original.engraving.customSummary)
          ? {
              customSummary: requested.engraving.customSummary ?? original.engraving.customSummary,
            }
          : {}),
        ...((requested.engraving.customizationPayload ?? original.engraving.customizationPayload)
          ? {
              customizationPayload:
                requested.engraving.customizationPayload ?? original.engraving.customizationPayload,
            }
          : {}),
      },
    };
  });
  const status: "approved" | "change" = input.action === "approve" ? "approved" : "change";
  const eventType = input.action === "approve" ? "proof_approved" : "proof_change_requested";
  const updated = await sql.query<{ id: string }>(
    `WITH updated_order AS (
       UPDATE store_orders
       SET fulfillment_status = $3, proof_note = $4, lines = $5::jsonb, updated_at = now()
     WHERE id = $1 AND payment_reference = $2 AND payment_status = 'success'
       AND fulfillment_status IN ('proof', 'change') AND lines = $8::jsonb
       RETURNING id
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details)
     SELECT id, $6, 'customer', $7::jsonb FROM updated_order
     RETURNING order_id`,
    [
      input.orderId,
      input.reference,
      status,
      input.note,
      JSON.stringify(safeLines),
      eventType,
      JSON.stringify({
        note: input.action === "request_change" ? input.note : "",
        line_count: safeLines.length,
      }),
      JSON.stringify(stored.lines),
    ],
  );
  if (!updated.length) {
    throw new PaymentError("This paid order can no longer be changed from the proof page.", 409);
  }
  return { status };
}

export async function getCustomerPaymentOrder(raw: unknown) {
  requireSameSiteRequest();
  const input = customerOrderLookupSchema.parse(raw);
  const sql = await getSql();
  const [stored] = await sql.query<StoredOrder>(
    `SELECT o.id, o.payment_reference, o.contact, o.lines, o.subtotal_kes,
            o.discount_kes, o.total_kes, o.amount_due_kes, o.amount_paid_kes,
            o.payment_status, o.fulfillment_status, o.proof_note,
            COALESCE(o.pre_dispatch_photo_url, '') AS pre_dispatch_photo_url,
            o.created_at,
            o.paid_at, p.channel AS payment_channel,
            p.provider_transaction_id
     FROM store_orders o
     JOIN store_payments p ON p.order_id = o.id
     WHERE o.id = $1 AND o.payment_reference = $2`,
    [input.orderId, input.reference],
  );
  if (!stored) throw new PaymentError("This order could not be found.", 404);
  return customerOrder(stored);
}

const nextStatuses: Record<OrderStatus | "awaiting_payment", OrderStatus[]> = {
  awaiting_payment: [],
  proof: ["change", "approved"],
  change: ["proof", "approved"],
  approved: ["production"],
  production: ["check"],
  check: ["out"],
  out: ["delivered"],
  delivered: [],
  received: [],
};

function assertPaymentAdmin(adminActor: AdminActor, message: string): string {
  const actor = authorizeAdminActor(adminActor);
  if (!actor) throw new PaymentError(message, 403);
  return actor;
}

export async function getAdminPayments(adminEmail: AdminActor, raw: unknown) {
  assertPaymentAdmin(adminEmail, "You are not allowed to view payment records.");
  const input = adminOrderListSchema.parse(raw);
  const sql = await getSql();
  const filter = `(
    $1 = 'all'
    OR ($1 = 'paid_active' AND o.payment_status = 'success' AND o.fulfillment_status NOT IN ('delivered', 'cancelled', 'refunded'))
    OR ($1 = 'payment_attention' AND o.payment_status <> 'success')
    OR ($1 = 'failed' AND o.payment_status = 'failed')
    OR ($1 = 'manual_refund' AND o.refund_status = 'manual_required')
    OR o.fulfillment_status = $1
  )`;
  const search = `(
    $2 = ''
    OR o.id ILIKE '%' || $2 || '%'
    OR o.payment_reference ILIKE '%' || $2 || '%'
    OR o.contact::text ILIKE '%' || $2 || '%'
    OR o.lines::text ILIKE '%' || $2 || '%'
    OR p.provider_transaction_id ILIKE '%' || $2 || '%'
  )`;
  const [count] = await sql.query<{ total: number }>(
    `SELECT count(*)::int AS total
     FROM store_orders o
     JOIN LATERAL (
       SELECT provider_transaction_id
       FROM store_payments
       WHERE order_id = o.id
       ORDER BY created_at DESC
       LIMIT 1
     ) p ON TRUE
     WHERE ${filter} AND ${search}`,
    [input.filter, input.query],
  );
  const records = await sql.query<AdminPaymentRow>(
    `SELECT o.id, o.contact, o.lines, o.subtotal_kes, o.discount_kes, o.total_kes,
          o.delivery_fee_kes, o.delivery_slot_name,
            o.amount_due_kes, o.amount_paid_kes, o.currency, o.payment_status,
            o.fulfillment_status, o.proof_note,
            COALESCE(o.pre_dispatch_photo_url, '') AS pre_dispatch_photo_url,
            COALESCE(o.refund_status, '') AS refund_status,
            COALESCE(o.refund_message, '') AS refund_message,
            o.created_at::text AS created_at,
            o.paid_at::text AS paid_at,
            o.payment_reference, p.provider_transaction_id, p.channel,
            p.provider_status, p.status AS transaction_status,
            COALESCE((
              SELECT json_agg(json_build_object(
                'eventType', e.event_type, 'actor', e.actor,
                'details', e.details, 'createdAt', e.created_at
              ) ORDER BY e.created_at)
              FROM store_order_events e WHERE e.order_id = o.id
            ), '[]'::json) AS events,
            COALESCE((
              SELECT json_agg(json_build_object(
                'recipient', n.recipient, 'status', n.status,
                'attempts', n.attempts, 'lastError', n.last_error, 'sentAt', n.sent_at
              ) ORDER BY n.recipient)
              FROM store_payment_notifications n WHERE n.payment_id = p.id
            ), '[]'::json) AS notifications
     FROM store_orders o
     JOIN LATERAL (
       SELECT *
       FROM store_payments
       WHERE order_id = o.id
       ORDER BY created_at DESC
       LIMIT 1
     ) p ON TRUE
     WHERE ${filter} AND ${search}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT $3::int OFFSET $4::int`,
    [input.filter, input.query, input.limit, input.offset],
  );
  const totalCount = count?.total ?? 0;
  return {
    records,
    totalCount,
    hasMore: input.offset + records.length < totalCount,
  };
}

export async function getAdminOrderOverview(adminEmail: AdminActor) {
  assertPaymentAdmin(adminEmail, "You are not allowed to view payment records.");
  const sql = await getSql();
  const [overview] = await sql.query<{
    total_orders: number;
    payment_follow_up: number;
    proof_decisions: number;
    production_and_qc: number;
    out_for_delivery: number;
    quote_follow_up: number;
    pending_reviews: number;
    hidden_products: number;
    paid_kes: number;
  }>(
    `SELECT
       count(*)::int AS total_orders,
       count(*) FILTER (WHERE payment_status <> 'success' AND fulfillment_status NOT IN ('cancelled', 'refunded'))::int AS payment_follow_up,
       count(*) FILTER (
         WHERE payment_status = 'success' AND fulfillment_status IN ('proof', 'change')
       )::int AS proof_decisions,
       count(*) FILTER (
         WHERE payment_status = 'success'
           AND fulfillment_status IN ('approved', 'production', 'check')
       )::int AS production_and_qc,
       count(*) FILTER (
         WHERE payment_status = 'success' AND fulfillment_status = 'out'
       )::int AS out_for_delivery,
       (SELECT count(*)::int FROM store_quote_requests WHERE status IN ('new', 'contacted'))
         AS quote_follow_up,
       (SELECT count(*)::int FROM store_customer_reviews WHERE status = 'pending' AND NOT is_archived)
         AS pending_reviews,
       (SELECT count(*)::int FROM catalog_products WHERE NOT is_published)
         AS hidden_products,
       COALESCE(sum(amount_paid_kes) FILTER (WHERE payment_status = 'success' AND fulfillment_status NOT IN ('cancelled', 'refunded')), 0) AS paid_kes
     FROM store_orders`,
  );
  if (!overview) throw new PaymentError("Order summary could not be loaded.", 500);
  const recentActivity = await sql.query<{
    id: string;
    kind: string;
    label: string;
    created_at: string;
  }>(
    `(
       SELECT 'order:' || e.id::text AS id, e.event_type AS kind,
              COALESCE(o.contact->>'name', e.order_id) || ' · ' || replace(e.event_type, '_', ' ') AS label,
              e.created_at::text AS created_at
       FROM store_order_events e
       JOIN store_orders o ON o.id = e.order_id
       ORDER BY e.created_at DESC LIMIT 5
     )
     UNION ALL
     (
       SELECT 'catalog:' || c.id::text AS id, c.event_type AS kind,
              c.product_slug || ' (' || c.event_type || ')' AS label,
              c.created_at::text AS created_at
       FROM catalog_admin_events c
       ORDER BY c.created_at DESC LIMIT 4
     )
     ORDER BY created_at DESC LIMIT 8`,
  );
  return { ...overview, recent_activity: recentActivity };
}

export async function getAdminCustomers(adminEmail: AdminActor) {
  assertPaymentAdmin(adminEmail, "You are not allowed to view customer records.");
  const sql = await getSql();
  return sql.query<{
    customer_key: string;
    name: string;
    phone: string;
    email: string;
    company: string;
    order_count: number;
    total_paid_kes: number;
    last_order_id: string;
    last_order_at: string;
    last_fulfillment_status: OrderStatus | "awaiting_payment" | "cancelled" | "refunded";
    admin_label: string;
    admin_notes: string;
  }>(
    `WITH customer_orders AS (
       SELECT
         id, created_at, contact, payment_status, amount_paid_kes, fulfillment_status,
         COALESCE(
           NULLIF(lower(trim(contact->>'email')), ''),
           NULLIF(regexp_replace(COALESCE(contact->>'phone', ''), '\\D', '', 'g'), ''),
           id
         ) AS customer_key
       FROM store_orders
     ),
     customer_totals AS (
       SELECT customer_key, count(*)::int AS order_count, sum(amount_paid_kes) AS total_paid_kes
       FROM customer_orders
       GROUP BY customer_key
     ),
     latest_orders AS (
       SELECT DISTINCT ON (customer_key)
         customer_key, id, created_at, contact, fulfillment_status
       FROM customer_orders
       ORDER BY customer_key, created_at DESC
     )
     SELECT
       latest.customer_key,
       COALESCE(latest.contact->>'name', '') AS name,
       COALESCE(latest.contact->>'phone', '') AS phone,
       COALESCE(latest.contact->>'email', '') AS email,
       COALESCE(latest.contact->>'company', '') AS company,
       totals.order_count,
       totals.total_paid_kes,
       latest.id AS last_order_id,
       latest.created_at::text AS last_order_at,
       latest.fulfillment_status AS last_fulfillment_status,
       COALESCE(notes.admin_label, '') AS admin_label,
       COALESCE(notes.admin_notes, '') AS admin_notes
     FROM customer_totals totals
     JOIN latest_orders latest USING (customer_key)
     LEFT JOIN store_customer_notes notes USING (customer_key)
     ORDER BY latest.created_at DESC`,
  );
}

export async function saveAdminCustomerNote(raw: unknown, adminActor: AdminActor) {
  const actorLabel = assertPaymentAdmin(
    adminActor,
    "You are not allowed to update customer notes.",
  );
  const input = adminCustomerNoteSchema.parse(raw);
  const sql = await getSql();
  await sql.query(
    `INSERT INTO store_customer_notes (customer_key, admin_label, admin_notes, updated_by)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (customer_key) DO UPDATE SET
       admin_label = EXCLUDED.admin_label,
       admin_notes = EXCLUDED.admin_notes,
       updated_by = EXCLUDED.updated_by,
       updated_at = now()`,
    [input.customerKey, input.adminLabel, input.adminNotes, actorLabel],
  );
  return { ok: true };
}

export async function getAdminDeliveryOrders(adminEmail: AdminActor) {
  assertPaymentAdmin(adminEmail, "You are not allowed to view delivery records.");
  const sql = await getSql();
  return sql.query<{
    id: string;
    name: string;
    phone: string;
    place: string;
    town: string;
    event_date: string;
    lines: CartLine[];
    total_kes: number;
    amount_paid_kes: number;
    fulfillment_status: "check" | "out" | "delivered";
    created_at: string;
    assigned_rider_id: string | null;
    assigned_rider: string | null;
    assigned_rider_phone: string | null;
    delivery_slot_id: string | null;
    delivery_slot_name: string | null;
    delivery_fee_kes: number;
    assigned_slot_id: string | null;
    assigned_slot_name: string | null;
    delivery_notes: string;
  }>(
    `SELECT
       o.id,
       COALESCE(o.contact->>'name', '') AS name,
       COALESCE(o.contact->>'phone', '') AS phone,
       COALESCE(o.contact->>'place', '') AS place,
       COALESCE(o.contact->>'town', '') AS town,
       COALESCE(o.contact->>'eventDate', '') AS event_date,
       o.lines, o.total_kes, o.amount_paid_kes, o.delivery_fee_kes, o.fulfillment_status,
       o.created_at::text AS created_at,
       o.delivery_slot_id,
       NULLIF(o.delivery_slot_name, '') AS delivery_slot_name,
       a.rider_id AS assigned_rider_id,
       r.name AS assigned_rider,
       r.phone AS assigned_rider_phone,
       a.slot_id AS assigned_slot_id,
       s.name AS assigned_slot_name,
       COALESCE(a.notes, '') AS delivery_notes
     FROM store_orders o
     LEFT JOIN store_delivery_assignments a ON a.order_id = o.id
     LEFT JOIN store_delivery_riders r ON r.id = a.rider_id
     LEFT JOIN store_delivery_slots s ON s.id = a.slot_id
     WHERE o.payment_status = 'success'
       AND o.fulfillment_status IN ('check', 'out', 'delivered')
     ORDER BY
       CASE o.fulfillment_status WHEN 'check' THEN 0 WHEN 'out' THEN 1 ELSE 2 END,
       o.created_at DESC
     LIMIT 200`,
  );
}

export async function updateAdminOrderStatus(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertPaymentAdmin(adminEmail, "You are not allowed to manage payments.");
  const input = adminStatusSchema.parse(raw);
  const sql = await getSql();
  const [order] = await sql.query<{
    fulfillment_status: OrderStatus | "awaiting_payment";
    payment_status: string;
    place: string;
    delivery_slot_id: string | null;
  }>(
    `SELECT fulfillment_status, payment_status, contact->>'place' AS place, delivery_slot_id
     FROM store_orders WHERE id = $1`,
    [input.orderId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);
  if (order.payment_status !== "success") {
    throw new PaymentError("Only a successfully paid order can move through production.", 409);
  }
  if (!nextStatuses[order.fulfillment_status].includes(input.status)) {
    throw new PaymentError("That order-status change is not allowed.", 409);
  }
  if (input.status === "out" && order.place !== "pickup" && order.delivery_slot_id) {
    const [assignment] = await sql.query<{ order_id: string }>(
      `SELECT a.order_id
       FROM store_delivery_assignments a
       JOIN store_delivery_riders r ON r.id = a.rider_id AND r.is_active
       WHERE a.order_id = $1 AND a.slot_id = $2`,
      [input.orderId, order.delivery_slot_id],
    );
    if (!order.delivery_slot_id || !assignment) {
      throw new PaymentError("Assign an active rider before dispatching this order.", 409);
    }
  }
  const updated = await sql.query(
    `WITH updated_order AS (
       UPDATE store_orders
       SET fulfillment_status = $2, updated_at = now()
       WHERE id = $1 AND payment_status = 'success' AND fulfillment_status = $3
         AND (
           $2 <> 'out'
           OR contact->>'place' = 'pickup'
           OR store_orders.delivery_slot_id IS NULL
           OR EXISTS (
             SELECT 1
             FROM store_delivery_assignments a
             JOIN store_delivery_riders r ON r.id = a.rider_id AND r.is_active
             WHERE a.order_id = store_orders.id
               AND a.slot_id = store_orders.delivery_slot_id
           )
         )
       RETURNING id
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details)
     SELECT id, 'fulfillment_status_changed', 'admin',
       jsonb_build_object('from', $3, 'to', $2, 'admin_email', $4::text)
     FROM updated_order
     RETURNING order_id`,
    [input.orderId, input.status, order.fulfillment_status, actorLabel],
  );
  if (!updated.length) {
    throw new PaymentError("This order was updated by someone else. Refresh and try again.", 409);
  }
  return { status: input.status };
}

export async function retryAdminPaymentNotifications(raw: unknown, adminEmail: AdminActor) {
  assertPaymentAdmin(adminEmail, "You are not allowed to manage payments.");
  const input = adminOrderLookupSchema.parse(raw);
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>(
    `SELECT id FROM store_payments WHERE order_id = $1 AND status = 'success'`,
    [input.orderId],
  );
  if (!rows.length) throw new PaymentError("No successful payment exists for this order.", 409);
  if (!env("RESEND_API_KEY") || !env("RESEND_FROM_EMAIL")) {
    throw new PaymentError(
      "Configure RESEND_API_KEY and RESEND_FROM_EMAIL before retrying email.",
      503,
    );
  }
  await sendAdminNotifications(rows[0]!.id, input.orderId);
  return { sent: true };
}

/** Verify an order directly with Paystack on behalf of an authorized admin. */
export async function verifyAdminPaystackPayment(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertPaymentAdmin(adminEmail, "You are not allowed to manage payments.");
  const input = adminOrderLookupSchema.parse(raw);
  const { secret } = assertPaymentConfiguration();
  const sql = await getSql();
  const [order] = await sql.query<{
    id: string;
    payment_reference: string;
  }>(`SELECT id, payment_reference FROM store_orders WHERE id = $1`, [input.orderId]);
  if (!order) {
    throw new PaymentError("Order not found.", 404);
  }

  const transaction = await verifyPaystackTransaction(order.payment_reference, secret);
  await persistVerifiedTransaction(order.payment_reference, transaction);

  const [updated] = await sql.query<{
    id: string;
    payment_reference: string;
    payment_status: "initializing" | "pending" | "success" | "failed";
    fulfillment_status: OrderStatus | "awaiting_payment";
    amount_paid_kes: number;
    channel: string | null;
    provider_status: string | null;
  }>(
    `SELECT o.id, o.payment_reference, o.payment_status, o.fulfillment_status,
            o.amount_paid_kes, p.channel, p.provider_status
     FROM store_orders o
     LEFT JOIN store_payments p ON p.order_id = o.id
     WHERE o.id = $1
     ORDER BY p.created_at DESC NULLS LAST
     LIMIT 1`,
    [order.id],
  );
  if (!updated) {
    throw new PaymentError("Order record disappeared after verification.", 404);
  }

  await sql.query(
    `INSERT INTO store_order_events (order_id, event_type, actor, details)
     VALUES ($1, 'admin_payment_verified', 'admin', $2::jsonb)`,
    [
      order.id,
      JSON.stringify({
        admin_email: actorLabel,
        reference: updated.payment_reference,
        payment_status: updated.payment_status,
        provider_status: updated.provider_status,
        channel: updated.channel,
      }),
    ],
  );

  return {
    orderId: updated.id,
    reference: updated.payment_reference,
    paymentStatus: updated.payment_status,
    fulfillmentStatus: updated.fulfillment_status,
    amountPaidKes: updated.amount_paid_kes,
    channel: updated.channel,
    providerStatus: updated.provider_status,
  };
}

/** Fetches live Paystack merchant wallet balance, bank settlements & order reconciliation counts. */
export async function getAdminPaystackSettlements(adminActor: AdminActor) {
  assertPaymentAdmin(adminActor, "You are not allowed to view Paystack settlements.");
  const secret = (env("PAYSTACK_SECRET_KEY") ?? "").trim();
  const sql = await getSql();

  const [orderSummary] = await sql.query<{
    pending_count: number;
    pending_kes: number;
    confirmed_count: number;
    confirmed_kes: number;
  }>(
    `SELECT
       count(*) FILTER (WHERE payment_status <> 'success' AND fulfillment_status NOT IN ('cancelled', 'refunded'))::int AS pending_count,
       COALESCE(sum(amount_due_kes) FILTER (WHERE payment_status <> 'success' AND fulfillment_status NOT IN ('cancelled', 'refunded')), 0)::int AS pending_kes,
       count(*) FILTER (WHERE payment_status = 'success' AND fulfillment_status NOT IN ('cancelled', 'refunded'))::int AS confirmed_count,
       COALESCE(sum(amount_paid_kes) FILTER (WHERE payment_status = 'success' AND fulfillment_status NOT IN ('cancelled', 'refunded')), 0)::int AS confirmed_kes
     FROM store_orders`,
  );

  if (!secret) {
    return {
      configured: false,
      isLiveKey: false,
      balances: [] as { currency: string; balanceKes: number }[],
      settlements: [] as {
        id: number;
        totalKes: number;
        status: string;
        settlementDate: string;
      }[],
      reconciliation: {
        pendingCount: orderSummary?.pending_count ?? 0,
        pendingKes: orderSummary?.pending_kes ?? 0,
        confirmedCount: orderSummary?.confirmed_count ?? 0,
        confirmedKes: orderSummary?.confirmed_kes ?? 0,
      },
    };
  }

  let balances: { currency: string; balanceKes: number }[] = [];
  let settlements: { id: number; totalKes: number; status: string; settlementDate: string }[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const [balRes, setRes] = await Promise.all([
      fetch("https://api.paystack.co/balance", {
        headers: { authorization: `Bearer ${secret}` },
        signal: controller.signal,
      }),
      fetch("https://api.paystack.co/settlement?perPage=6", {
        headers: { authorization: `Bearer ${secret}` },
        signal: controller.signal,
      }),
    ]);
    clearTimeout(timer);

    if (balRes.ok) {
      const balJson = (await balRes.json()) as PaystackResponse<
        Array<{ currency?: string; balance?: number }>
      >;
      if (balJson.status && Array.isArray(balJson.data)) {
        balances = balJson.data.map((b) => ({
          currency: b.currency || "KES",
          balanceKes: Math.round(Number(b.balance ?? 0) / 100),
        }));
      }
    }
    if (setRes.ok) {
      const setJson = (await setRes.json()) as PaystackResponse<
        Array<{
          id?: number;
          total_amount?: number;
          status?: string;
          settlement_date?: string;
        }>
      >;
      if (setJson.status && Array.isArray(setJson.data)) {
        settlements = setJson.data.map((s) => ({
          id: Number(s.id ?? 0),
          totalKes: Math.round(Number(s.total_amount ?? 0) / 100),
          status: s.status || "pending",
          settlementDate: s.settlement_date || "",
        }));
      }
    }
  } catch {
    // Graceful fallback when sandboxed / offline
  }

  return {
    configured: true,
    isLiveKey: secret.startsWith("sk_live_"),
    balances,
    settlements,
    reconciliation: {
      pendingCount: orderSummary?.pending_count ?? 0,
      pendingKes: orderSummary?.pending_kes ?? 0,
      confirmedCount: orderSummary?.confirmed_count ?? 0,
      confirmedKes: orderSummary?.confirmed_kes ?? 0,
    },
  };
}

/** Cancels or marks an order refunded, submitting a live Paystack refund when paid & configured. */
export async function reverseAdminOrderStatus(raw: unknown, adminActor: AdminActor) {
  const actorLabel = assertPaymentAdmin(adminActor, "You are not allowed to reverse orders.");
  const input = adminReversalSchema.parse(raw);
  const sql = await getSql();
  const [order] = await sql.query<{
    id: string;
    payment_status: string;
    fulfillment_status: string;
    payment_reference: string;
    provider_transaction_id: string | null;
  }>(
    `SELECT o.id, o.payment_status, o.fulfillment_status, o.payment_reference, p.provider_transaction_id
     FROM store_orders o
     LEFT JOIN store_payments p ON p.order_id = o.id
     WHERE o.id = $1
     ORDER BY p.created_at DESC
     LIMIT 1`,
    [input.orderId],
  );

  if (!order) throw new PaymentError("Order not found.", 404);
  if (order.fulfillment_status === "cancelled" || order.fulfillment_status === "refunded") {
    throw new PaymentError(`Order is already marked ${order.fulfillment_status}.`, 409);
  }
  if (input.status === "refunded" && order.payment_status !== "success") {
    throw new PaymentError(
      "Only paid orders can be marked refunded. Use Cancel for unpaid orders.",
      409,
    );
  }

  let refundStatus = "";
  let refundMessage = "";
  const shouldRefund =
    input.status === "refunded" ||
    (input.status === "cancelled" && input.issueRefund === true && order.payment_status === "success");

  if (shouldRefund) {
    const secret = (env("PAYSTACK_SECRET_KEY") ?? "").trim();
    const txRef = order.provider_transaction_id || order.payment_reference;
    if (!secret) {
      refundStatus = "manual_required";
      refundMessage = "PAYSTACK_SECRET_KEY not configured; reconcile customer refund manually.";
    } else {
      try {
        const refundPayload: Record<string, unknown> = {
          transaction: txRef,
          customer_note: input.reason || "Order refunded via TouchAwards Desk",
        };
        if (input.refundAmountKes && input.refundAmountKes > 0) {
          refundPayload.amount = toMinorUnits(input.refundAmountKes);
        }
        const res = await fetch("https://api.paystack.co/refund", {
          method: "POST",
          headers: {
            authorization: `Bearer ${secret}`,
            "content-type": "application/json",
          },
          body: JSON.stringify(refundPayload),
        });
        const body = (await res.json().catch(() => ({}))) as PaystackResponse<{
          status?: string;
        }>;
        if (res.ok && body.status) {
          refundStatus = "submitted";
          refundMessage = body.message || "Paystack refund submitted.";
          if (input.refundAmountKes) {
            refundMessage = `${refundMessage} (${input.refundAmountKes.toLocaleString()} KES)`;
          }
        } else {
          refundStatus = "manual_required";
          refundMessage =
            body.message || "Paystack could not auto-refund this channel; process manually.";
        }
      } catch {
        refundStatus = "manual_required";
        refundMessage = "Could not reach Paystack API; reconcile customer refund manually.";
      }
    }
  }

  await sql.query(
    `WITH updated_order AS (
       UPDATE store_orders
       SET fulfillment_status = $2,
           refund_status = CASE WHEN $9::boolean THEN $7 ELSE refund_status END,
           refund_message = CASE WHEN $9::boolean THEN $8 ELSE refund_message END,
           updated_at = now()
       WHERE id = $1
       RETURNING id
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details)
     SELECT id, $3, 'admin',
       jsonb_build_object(
         'from', $4::text,
         'to', $2::text,
         'reason', $5::text,
         'admin_email', $6::text,
         'refund_status', $7::text,
         'refund_message', $8::text,
         'refund_amount_kes', $10::int
       )
     FROM updated_order`,
    [
      input.orderId,
      input.status,
      input.status === "refunded" ? "admin_order_refunded" : "admin_order_cancelled",
      order.fulfillment_status,
      input.reason,
      actorLabel,
      refundStatus,
      refundMessage,
      shouldRefund,
      input.refundAmountKes ?? null,
    ],
  );

  return { status: input.status, refundStatus, refundMessage };
}

/** Saves pre-dispatch QC proof photo URL on a paid order so the customer can see it live. */
export async function setAdminPreDispatchPhoto(raw: unknown, adminActor: AdminActor) {
  const actorLabel = assertPaymentAdmin(adminActor, "You are not allowed to attach QC photos.");
  const input = adminPreDispatchPhotoSchema.parse(raw);
  const sql = await getSql();
  const [updated] = await sql.query<{ id: string }>(
    `WITH upd AS (
       UPDATE store_orders
       SET pre_dispatch_photo_url = $2, updated_at = now()
       WHERE id = $1
       RETURNING id
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details)
     SELECT id, 'admin_pre_dispatch_photo', 'admin',
       jsonb_build_object('photo_url', $2::text, 'admin_email', $3::text)
     FROM upd
     RETURNING order_id AS id`,
    [input.orderId, input.photoUrl, actorLabel],
  );
  if (!updated) throw new PaymentError("Order not found.", 404);
  return { orderId: updated.id, photoUrl: input.photoUrl };
}

/** Safely deletes strictly unpaid abandoned checkouts (never paid orders). */
export async function deleteUnpaidAdminOrder(orderId: string, adminActor: AdminActor) {
  assertPaymentAdmin(adminActor, "You are not allowed to remove unpaid orders.");
  const parsedId = adminOrderLookupSchema.parse({ orderId }).orderId;
  const sql = await getSql();
  const [order] = await sql.query<{ id: string; payment_status: string }>(
    `SELECT id, payment_status FROM store_orders WHERE id = $1`,
    [parsedId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);
  if (order.payment_status === "success") {
    throw new PaymentError(
      "Paid orders cannot be deleted. Cancel or Mark refunded instead to preserve records.",
      409,
    );
  }
  await sql.query(
    `DELETE FROM store_payment_notifications
     WHERE payment_id IN (SELECT id FROM store_payments WHERE order_id = $1)`,
    [parsedId],
  );
  await sql.query(`DELETE FROM store_payments WHERE order_id = $1`, [parsedId]);
  await sql.query(`DELETE FROM store_order_events WHERE order_id = $1`, [parsedId]);
  await sql.query(`DELETE FROM store_orders WHERE id = $1 AND payment_status <> 'success'`, [
    parsedId,
  ]);
  return { deleted: parsedId };
}

/** Live global quick-jump search across orders, quotes, and awards for Cmd+K. */
export async function searchAdminDesk(query: string, adminActor: AdminActor) {
  assertPaymentAdmin(adminActor, "Admin search requires Desk authorization.");
  const q = query.trim();
  if (q.length < 2) return { orders: [], quotes: [], products: [] };
  const sql = await getSql();
  const [orders, quotes, products] = await Promise.all([
    sql.query<{ id: string; name: string; status: string; total_kes: number }>(
      `SELECT id, COALESCE(contact->>'name', id) AS name, fulfillment_status AS status, total_kes
       FROM store_orders
       WHERE id ILIKE '%' || $1 || '%'
          OR payment_reference ILIKE '%' || $1 || '%'
          OR contact::text ILIKE '%' || $1 || '%'
       ORDER BY created_at DESC LIMIT 5`,
      [q],
    ),
    sql.query<{ id: string; name: string; organisation: string; status: string }>(
      `SELECT id, name, organisation, status
       FROM store_quote_requests
       WHERE id ILIKE '%' || $1 || '%'
          OR name ILIKE '%' || $1 || '%'
          OR organisation ILIKE '%' || $1 || '%'
       ORDER BY created_at DESC LIMIT 4`,
      [q],
    ),
    sql.query<{ slug: string; sku: string; name: string }>(
      `SELECT slug, sku, COALESCE(data->>'name', slug) AS name
       FROM catalog_products
       WHERE slug ILIKE '%' || $1 || '%'
          OR sku ILIKE '%' || $1 || '%'
          OR (data->>'name') ILIKE '%' || $1 || '%'
       ORDER BY sort_order LIMIT 4`,
      [q],
    ),
  ]);
  return { orders, quotes, products };
}

/**
 * Audit-logged manual status conversion with proof (e.g., failed -> refunded,
 * pending -> approved via M-Pesa/Bank ref + optional proof screenshot).
 * Never calls Paystack automatically.
 */
export async function reconcileAdminOrderStatus(raw: unknown, adminActor: AdminActor) {
  const actorLabel = assertPaymentAdmin(
    adminActor,
    "You are not allowed to reconcile order statuses.",
  );
  const input = adminReconcileSchema.parse(raw);
  const sql = await getSql();

  const [order] = await sql.query<{
    id: string;
    payment_status: string;
    fulfillment_status: string;
    amount_paid_kes: number;
  }>(
    `SELECT id, payment_status, fulfillment_status, amount_paid_kes
     FROM store_orders
     WHERE id = $1`,
    [input.orderId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);

  const nextPaymentStatus = input.toPaymentStatus ?? order.payment_status;
  const isRefundTarget = input.toFulfillmentStatus === "refunded";
  const isPaidFulfillment = ["proof", "change", "approved", "production", "check", "out", "delivered"].includes(
    input.toFulfillmentStatus,
  );
  const effectivePaymentStatus =
    input.toPaymentStatus ??
    (isPaidFulfillment && order.payment_status !== "success" ? "success" : order.payment_status);

  const refundMsg = isRefundTarget
    ? `Reconciled via ${input.paymentMethod} · Ref: ${input.proofReference}${
        input.amountKes > 0 ? ` (KES ${input.amountKes.toLocaleString()})` : ""
      }`
    : null;

  await sql.query(
    `WITH upd AS (
       UPDATE store_orders
       SET fulfillment_status = $2,
           payment_status = $3,
           amount_paid_kes = CASE
             WHEN $3 = 'success' AND amount_paid_kes = 0 AND $4 > 0 THEN $4
             ELSE amount_paid_kes
           END,
           paid_at = CASE
             WHEN $3 = 'success' AND paid_at IS NULL THEN now()
             ELSE paid_at
           END,
           refund_status = CASE WHEN $5::boolean THEN 'reconciled' ELSE refund_status END,
           refund_message = CASE WHEN $5::boolean THEN $6 ELSE refund_message END,
           updated_at = now()
       WHERE id = $1
       RETURNING id
     )
     INSERT INTO store_order_events (order_id, event_type, actor, details)
     SELECT id, 'admin_order_reconciled', 'admin',
       jsonb_build_object(
         'fromFulfillment', $7::text,
         'toFulfillment', $2::text,
         'fromPayment', $8::text,
         'toPayment', $3::text,
         'paymentMethod', $9::text,
         'amountKes', $4::int,
         'proofReference', $10::text,
         'proofUrl', $11::text,
         'note', $12::text,
         'admin_email', $13::text
       )
     FROM upd`,
    [
      input.orderId,
      input.toFulfillmentStatus,
      effectivePaymentStatus || nextPaymentStatus,
      input.amountKes,
      isRefundTarget,
      refundMsg,
      order.fulfillment_status,
      order.payment_status,
      input.paymentMethod,
      input.proofReference,
      input.proofUrl || "",
      input.note || `Converted ${order.fulfillment_status} → ${input.toFulfillmentStatus} with proof`,
      actorLabel,
    ],
  );

  return {
    orderId: input.orderId,
    fulfillmentStatus: input.toFulfillmentStatus,
    paymentStatus: effectivePaymentStatus,
  };
}

/** Verifies all unpaid orders with Paystack first (recovering late payments) and removes genuine abandoned attempts. */
export async function cleanupUnpaidAdminOrders(adminActor: AdminActor) {
  assertPaymentAdmin(adminActor, "You are not allowed to clean up unpaid orders.");
  const { secret } = assertPaymentConfiguration();
  const sql = await getSql();

  const unpaid = await sql.query<{ id: string; payment_reference: string }>(
    `SELECT id, payment_reference
     FROM store_orders
     WHERE payment_status <> 'success'
       AND fulfillment_status NOT IN ('cancelled', 'refunded')
     ORDER BY created_at DESC
     LIMIT 100`,
  );

  let recovered = 0;
  let deleted = 0;

  for (const row of unpaid) {
    let isPaid = false;
    try {
      const tx = await verifyPaystackTransaction(row.payment_reference, secret);
      if (tx.status === "success") {
        await persistVerifiedTransaction(row.payment_reference, tx);
        isPaid = true;
        recovered++;
      }
    } catch {
      // Reference not paid or never reached Paystack
    }

    if (!isPaid) {
      await sql.query(
        `DELETE FROM store_payment_notifications
         WHERE payment_id IN (SELECT id FROM store_payments WHERE order_id = $1)`,
        [row.id],
      );
      await sql.query(`DELETE FROM store_payments WHERE order_id = $1`, [row.id]);
      await sql.query(`DELETE FROM store_order_events WHERE order_id = $1`, [row.id]);
      await sql.query(`DELETE FROM store_orders WHERE id = $1 AND payment_status <> 'success'`, [
        row.id,
      ]);
      deleted++;
    }
  }

  return { checked: unpaid.length, recovered, deleted };
}

type ConciergeResolutionState = {
  token: string;
  status: "open" | "awaiting_topup" | "resolved";
  reason: string;
  suggestedSlugs: string[];
  complimentaryTouch: string;
  allowBrowseAll: boolean;
  summary?: string;
  pendingTopupRef?: string;
  pendingNewSlug?: string;
  pendingDiffKes?: number;
};

async function loadLatestConciergeEvent(orderId: string): Promise<ConciergeResolutionState | null> {
  const sql = await getSql();
  const [row] = await sql.query<{ details: ConciergeResolutionState }>(
    `SELECT details
     FROM store_order_events
     WHERE order_id = $1
       AND event_type IN ('admin_concierge_resolution', 'customer_concierge_resolved')
     ORDER BY created_at DESC
     LIMIT 1`,
    [orderId],
  );
  return row?.details ?? null;
}

/** Saves or updates a Concierge Blank-Unavailable Swap link for an order. */
export async function saveAdminConciergeResolution(raw: unknown, adminActor: AdminActor) {
  const actorLabel = assertPaymentAdmin(
    adminActor,
    "You are not allowed to create concierge resolution links.",
  );
  const input = adminConciergeOfferSchema.parse(raw);
  const sql = await getSql();

  const [order] = await sql.query<{ id: string }>(
    `SELECT id FROM store_orders WHERE id = $1`,
    [input.orderId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);

  const existing = await loadLatestConciergeEvent(input.orderId);
  const token = existing?.token || randomBytes(12).toString("hex");
  const state: ConciergeResolutionState = {
    token,
    status: "open",
    reason: input.reason,
    suggestedSlugs: input.suggestedSlugs,
    complimentaryTouch: input.complimentaryTouch,
    allowBrowseAll: input.allowBrowseAll,
  };

  await sql.query(
    `INSERT INTO store_order_events (order_id, event_type, actor, details)
     VALUES ($1, 'admin_concierge_resolution', 'admin', $2::jsonb)`,
    [input.orderId, JSON.stringify({ ...state, admin_email: actorLabel })],
  );

  const requestOrigin = new URL(getRequest().url).origin;
  return {
    token,
    resolveUrl: `${requestOrigin}/resolve/${input.orderId}?token=${token}`,
    state,
  };
}

/** Public token-verified loader for /resolve/$orderId. */
export async function getCustomerConciergeResolution(orderId: string, token: string) {
  const sql = await getSql();
  const [order] = await sql.query<{
    id: string;
    contact: OrderContact;
    lines: CartLine[];
    total_kes: number;
    subtotal_kes: number;
    delivery_fee_kes: number;
    amount_paid_kes: number;
    fulfillment_status: string;
    payment_reference: string;
  }>(
    `SELECT id, contact, lines, total_kes, subtotal_kes, delivery_fee_kes,
            amount_paid_kes, fulfillment_status, payment_reference
     FROM store_orders
     WHERE id = $1`,
    [orderId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);

  const state = await loadLatestConciergeEvent(orderId);
  if (!state || state.token !== token) {
    throw new PaymentError("Concierge resolution link not found or expired.", 404);
  }

  const catalog = await getPublicCatalogData();
  const activeProducts = catalog.products;
  const suggestedProducts = state.suggestedSlugs
    .map((slug) => activeProducts.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const primaryLine = order.lines[0];
  const paidItemsKes = Math.max(0, Number(order.subtotal_kes || order.total_kes - order.delivery_fee_kes));

  return {
    state,
    order: {
      id: order.id,
      senderFirstName: (order.contact?.name || "Friend").split(" ")[0],
      company: order.contact?.company || "",
      currentSlug: primaryLine?.slug || "",
      currentQty: primaryLine ? Math.max(primaryLine.qty, primaryLine.names.length, 1) : 1,
      primaryLine: primaryLine ?? null,
      paidItemsKes,
      deliveryFeeKes: order.delivery_fee_kes,
      paidTotalKes: order.amount_paid_kes || order.total_kes,
      fulfillmentStatus: order.fulfillment_status,
      paymentReference: order.payment_reference,
    },
    suggestedProducts,
    catalogProducts: state.allowBrowseAll ? activeProducts : [],
  };
}

/** Public token-verified action handler for /resolve/$orderId. */
export async function applyCustomerConciergeResolution(raw: unknown) {
  const input = customerResolveActionSchema.parse(raw);
  const sql = await getSql();
  const [order] = await sql.query<{
    id: string;
    contact: OrderContact;
    lines: CartLine[];
    total_kes: number;
    subtotal_kes: number;
    delivery_fee_kes: number;
    amount_paid_kes: number;
    payment_reference: string;
    provider_transaction_id: string | null;
  }>(
    `SELECT o.id, o.contact, o.lines, o.total_kes, o.subtotal_kes, o.delivery_fee_kes,
            o.amount_paid_kes, o.payment_reference, p.provider_transaction_id
     FROM store_orders o
     LEFT JOIN store_payments p ON p.order_id = o.id
     WHERE o.id = $1
     ORDER BY p.created_at DESC NULLS LAST
     LIMIT 1`,
    [input.orderId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);

  const state = await loadLatestConciergeEvent(input.orderId);
  if (!state || state.token !== input.token) {
    throw new PaymentError("Concierge resolution link not found or expired.", 404);
  }
  if (state.status === "resolved") {
    return { state, alreadyResolved: true };
  }

  const catalog = await getPublicCatalogData();
  const paidItemsKes = Math.max(0, Number(order.subtotal_kes || order.total_kes - order.delivery_fee_kes));

  if (input.action === "confirm_topup") {
    const ref = input.topupRef || state.pendingTopupRef;
    if (!ref || state.pendingTopupRef !== ref || !state.pendingNewSlug) {
      throw new PaymentError("Invalid top-up reference.", 400);
    }
    const { secret } = assertPaymentConfiguration();
    const tx = await verifyPaystackTransaction(ref, secret);
    if (tx.status !== "success") {
      throw new PaymentError("Top-up payment not confirmed yet. Please wait a moment.", 409);
    }

    const replacement = getProduct(state.pendingNewSlug, catalog.products);
    if (!replacement) throw new PaymentError("Replacement product no longer available.", 404);

    const updatedLines = order.lines.map((l, idx) =>
      idx === 0 ? { ...l, slug: replacement.slug } : l,
    );
    const diff = state.pendingDiffKes ?? 0;
    const newTotal = order.total_kes + diff;

    await sql.query(
      `UPDATE store_orders
       SET lines = $2::jsonb,
           subtotal_kes = subtotal_kes + $3,
           total_kes = $4,
           amount_paid_kes = amount_paid_kes + $3,
           fulfillment_status = 'proof',
           proof_note = CASE
             WHEN $5::text <> '' THEN COALESCE(proof_note, '') || E'\n[Concierge Bonus: ' || $5::text || ']'
             ELSE proof_note
           END,
           updated_at = now()
       WHERE id = $1`,
      [order.id, JSON.stringify(updatedLines), diff, newTotal, state.complimentaryTouch],
    );

    const resolved: ConciergeResolutionState = {
      ...state,
      status: "resolved",
      summary: `Swapped to ${replacement.name} (top-up ${diff.toLocaleString()} KES confirmed). Your order is back in Proof Review!`,
    };
    await sql.query(
      `INSERT INTO store_order_events (order_id, event_type, actor, details)
       VALUES ($1, 'customer_concierge_resolved', 'customer', $2::jsonb)`,
      [order.id, JSON.stringify(resolved)],
    );
    return { state: resolved };
  }

  if (input.action === "swap") {
    if (!input.newSlug) throw new PaymentError("Choose a replacement award.", 400);
    const replacement = getProduct(input.newSlug, catalog.products);
    if (!replacement) throw new PaymentError("Selected award is unavailable.", 404);

    const primaryLine = order.lines[0];
    const nextLines: CartLine[] = primaryLine
      ? [{ ...primaryLine, slug: replacement.slug }, ...order.lines.slice(1)]
      : [];
    const priced = priceCart(nextLines, "", catalog.products);
    const diff = Math.round(priced.total - paidItemsKes);

    if (diff > 0) {
      const { secret } = assertPaymentConfiguration();
      const requestOrigin = new URL(getRequest().url).origin;
      const topupRef = `TA-RES-${order.id.slice(0, 8)}-${Date.now()}`;
      const callbackUrl = `${requestOrigin}/resolve/${order.id}?token=${input.token}&topup=1&ref=${topupRef}`;

      const res = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          authorization: `Bearer ${secret}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          email: order.contact.email,
          amount: toMinorUnits(diff),
          currency: "KES",
          reference: topupRef,
          callback_url: callbackUrl,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as PaystackResponse<{
        authorization_url?: string;
      }>;
      if (!res.ok || !json.status || !json.data?.authorization_url) {
        throw new PaymentError("Could not initialize Paystack top-up.", 502);
      }

      const awaiting: ConciergeResolutionState = {
        ...state,
        status: "awaiting_topup",
        pendingTopupRef: topupRef,
        pendingNewSlug: replacement.slug,
        pendingDiffKes: diff,
        summary: `Awaiting ${diff.toLocaleString()} KES top-up for ${replacement.name}.`,
      };
      await sql.query(
        `INSERT INTO store_order_events (order_id, event_type, actor, details)
         VALUES ($1, 'admin_concierge_resolution', 'customer', $2::jsonb)`,
        [order.id, JSON.stringify(awaiting)],
      );

      return {
        requiresPayment: true,
        redirectUrl: json.data.authorization_url,
        diffKes: diff,
        state: awaiting,
      };
    }

    // Even swap or lesser-priced award (refund surplus if diff < 0)
    const surplus = diff < 0 ? Math.abs(diff) : 0;
    let surplusNote = "";
    if (surplus > 0) {
      const secret = (env("PAYSTACK_SECRET_KEY") ?? "").trim();
      const txRef = order.provider_transaction_id || order.payment_reference;
      if (secret) {
        const refRes = await fetch("https://api.paystack.co/refund", {
          method: "POST",
          headers: {
            authorization: `Bearer ${secret}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            transaction: txRef,
            amount: toMinorUnits(surplus),
            customer_note: `Award swap surplus refund for order ${order.id}`,
          }),
        });
        const refJson = (await refRes.json().catch(() => ({}))) as PaystackResponse<unknown>;
        surplusNote =
          refRes.ok && refJson.status
            ? ` Surplus ${surplus.toLocaleString()} KES refund queued via Paystack.`
            : ` Surplus ${surplus.toLocaleString()} KES will be refunded manually via M-Pesa.`;
      }
    }

    await sql.query(
      `UPDATE store_orders
       SET lines = $2::jsonb,
           subtotal_kes = $3,
           total_kes = $3 + delivery_fee_kes,
           fulfillment_status = 'proof',
           proof_note = CASE
             WHEN $4::text <> '' THEN COALESCE(proof_note, '') || E'\n[Concierge Bonus: ' || $4::text || ']'
             ELSE proof_note
           END,
           updated_at = now()
       WHERE id = $1`,
      [order.id, JSON.stringify(nextLines), priced.total, state.complimentaryTouch],
    );

    const resolved: ConciergeResolutionState = {
      ...state,
      status: "resolved",
      summary: `Swapped to ${replacement.name}!${surplusNote} Your order is now in Proof Review.`,
    };
    await sql.query(
      `INSERT INTO store_order_events (order_id, event_type, actor, details)
       VALUES ($1, 'customer_concierge_resolved', 'customer', $2::jsonb)`,
      [order.id, JSON.stringify(resolved)],
    );
    return { state: resolved };
  }

  // full_refund
  const secret = (env("PAYSTACK_SECRET_KEY") ?? "").trim();
  const txRef = order.provider_transaction_id || order.payment_reference;
  let refundStatus = "manual_required";
  let refundMessage = "Manual M-Pesa/Bank refund required.";
  if (secret) {
    const refRes = await fetch("https://api.paystack.co/refund", {
      method: "POST",
      headers: {
        authorization: `Bearer ${secret}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        transaction: txRef,
        customer_note: `Customer requested full refund via concierge link (${order.id})`,
      }),
    });
    const refJson = (await refRes.json().catch(() => ({}))) as PaystackResponse<unknown>;
    if (refRes.ok && refJson.status) {
      refundStatus = "submitted";
      refundMessage = refJson.message || "Paystack refund submitted.";
    } else {
      refundMessage = refJson.message || refundMessage;
    }
  }

  await sql.query(
    `UPDATE store_orders
     SET fulfillment_status = 'refunded',
         refund_status = $2,
         refund_message = $3,
         updated_at = now()
     WHERE id = $1`,
    [order.id, refundStatus, refundMessage],
  );

  const resolved: ConciergeResolutionState = {
    ...state,
    status: "resolved",
    summary:
      refundStatus === "submitted"
        ? `Full refund of ${(order.amount_paid_kes || order.total_kes).toLocaleString()} KES submitted via Paystack.`
        : `Refund logged (${refundMessage}). Our team will settle via M-Pesa shortly.`,
  };
  await sql.query(
    `INSERT INTO store_order_events (order_id, event_type, actor, details)
     VALUES ($1, 'customer_concierge_resolved', 'customer', $2::jsonb)`,
    [order.id, JSON.stringify(resolved)],
  );
  return { state: resolved };
}
