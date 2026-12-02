import { env } from "@/lib/env.server";
import { getSql } from "@/lib/db";
import { isAdminEmail } from "@/lib/payments/core";
import { analyticsRangeSchema, ANALYTICS_TIME_ZONE } from "./input";

type PaymentStatus = "initializing" | "pending" | "failed";
type FulfillmentStatus =
  | "awaiting_payment"
  | "proof"
  | "change"
  | "approved"
  | "production"
  | "check"
  | "out"
  | "delivered";
type QuoteStatus = "new" | "contacted" | "quoted" | "won" | "closed";

type OrderBucket = {
  payment_status: PaymentStatus | "success";
  fulfillment_status: FulfillmentStatus;
  orders: number;
  dispatch_assigned: number;
};

function assertAdminEmail(email: string) {
  if (!isAdminEmail(email, env("ADMIN_EMAILS") ?? "")) {
    throw new Error("You are not allowed to view admin analytics.");
  }
}

export async function getAdminAnalytics(rawRange: unknown, adminEmail: string) {
  assertAdminEmail(adminEmail);
  const range = analyticsRangeSchema.parse(rawRange);
  const sql = await getSql();
  const dateParams = [range.startDate, range.endDate];
  const localStart = "($1::date::timestamp AT TIME ZONE 'Africa/Nairobi')";
  const localEnd = "(($2::date + 1)::timestamp AT TIME ZONE 'Africa/Nairobi')";

  const [paidRows, orderBuckets, quoteBuckets] = await Promise.all([
    sql.query<{ paid_orders: number; paid_revenue_kes: number }>(
      `SELECT count(*)::int AS paid_orders,
              COALESCE(sum(amount_paid_kes), 0)::int AS paid_revenue_kes
       FROM store_orders
       WHERE payment_status = 'success'
         AND paid_at >= ${localStart}
         AND paid_at < ${localEnd}`,
      dateParams,
    ),
    sql.query<OrderBucket>(
      `SELECT o.payment_status, o.fulfillment_status,
              count(*)::int AS orders,
              count(*) FILTER (
                WHERE o.fulfillment_status = 'out'
                  AND EXISTS (
                    SELECT 1 FROM store_delivery_assignments d
                    WHERE d.order_id = o.id
                  )
              )::int AS dispatch_assigned
       FROM store_orders o
       WHERE o.created_at >= ${localStart}
         AND o.created_at < ${localEnd}
       GROUP BY o.payment_status, o.fulfillment_status`,
      dateParams,
    ),
    sql.query<{ status: QuoteStatus; requests: number }>(
      `SELECT status, count(*)::int AS requests
       FROM store_quote_requests
       WHERE created_at >= ${localStart}
         AND created_at < ${localEnd}
       GROUP BY status`,
      dateParams,
    ),
  ]);

  const paymentCounts: Record<PaymentStatus, number> = {
    initializing: 0,
    pending: 0,
    failed: 0,
  };
  const fulfillmentCounts: Record<FulfillmentStatus, number> = {
    awaiting_payment: 0,
    proof: 0,
    change: 0,
    approved: 0,
    production: 0,
    check: 0,
    out: 0,
    delivered: 0,
  };
  const quoteCounts: Record<QuoteStatus, number> = {
    new: 0,
    contacted: 0,
    quoted: 0,
    won: 0,
    closed: 0,
  };
  let ordersInRange = 0;
  let dispatchAssigned = 0;

  for (const bucket of orderBuckets) {
    ordersInRange += bucket.orders;
    fulfillmentCounts[bucket.fulfillment_status] += bucket.orders;
    if (bucket.payment_status !== "success") {
      paymentCounts[bucket.payment_status] += bucket.orders;
    }
    if (bucket.fulfillment_status === "out") {
      dispatchAssigned += bucket.dispatch_assigned;
    }
  }
  for (const bucket of quoteBuckets) quoteCounts[bucket.status] = bucket.requests;

  return {
    range: { ...range, timeZone: ANALYTICS_TIME_ZONE },
    paidOrders: paidRows[0]?.paid_orders ?? 0,
    paidRevenueKes: paidRows[0]?.paid_revenue_kes ?? 0,
    ordersInRange,
    payments: {
      ...paymentCounts,
      attention: paymentCounts.initializing + paymentCounts.pending + paymentCounts.failed,
    },
    fulfillment: fulfillmentCounts,
    dispatch: {
      outForDelivery: fulfillmentCounts.out,
      delivered: fulfillmentCounts.delivered,
      assigned: dispatchAssigned,
      awaitingAssignment: fulfillmentCounts.out - dispatchAssigned,
    },
    quoteRequests: {
      total: Object.values(quoteCounts).reduce((total, count) => total + count, 0),
      statuses: quoteCounts,
    },
  };
}
