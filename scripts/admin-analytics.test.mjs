import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("admin analytics aggregates bounded payment, fulfilment, dispatch and quote metrics", async () => {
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
    const { getSql } = await vite.ssrLoadModule("/src/lib/db.ts");
    const { getAdminAnalytics } = await vite.ssrLoadModule(
      "/src/lib/analytics/queries.server.ts",
    );
    const { analyticsRangeSchema } = await vite.ssrLoadModule("/src/lib/analytics/input.ts");
    const sql = await getSql();
    const range = { startDate: "2026-10-10", endDate: "2026-10-12" };

    await sql.query(
      `INSERT INTO store_delivery_riders (id, name, phone)
       VALUES ('analytics-rider', 'Synthetic Rider', '+254700000000')`,
    );
    await sql.query(
      `INSERT INTO store_delivery_slots (id, name, start_hour, end_hour)
       VALUES ('analytics-slot', 'Synthetic Window', 9, 12)`,
    );

    const orders = [
      {
        id: "analytics-paid-proof",
        payment: "success",
        fulfillment: "proof",
        amountPaid: 2500,
        createdAt: "2026-10-09T21:00:00Z",
        paidAt: "2026-10-09T22:00:00Z",
      },
      {
        id: "analytics-failed",
        payment: "failed",
        fulfillment: "awaiting_payment",
        amountPaid: 0,
        createdAt: "2026-10-10T12:00:00Z",
      },
      {
        id: "analytics-pending",
        payment: "pending",
        fulfillment: "awaiting_payment",
        amountPaid: 0,
        createdAt: "2026-10-11T12:00:00Z",
      },
      {
        id: "analytics-initializing",
        payment: "initializing",
        fulfillment: "awaiting_payment",
        amountPaid: 0,
        createdAt: "2026-10-11T13:00:00Z",
      },
      {
        id: "analytics-assigned-dispatch",
        payment: "success",
        fulfillment: "out",
        amountPaid: 4000,
        createdAt: "2026-10-12T10:00:00Z",
        paidAt: "2026-10-12T20:59:59Z",
        assigned: true,
      },
      {
        id: "analytics-unassigned-dispatch",
        payment: "success",
        fulfillment: "out",
        amountPaid: 3000,
        createdAt: "2026-10-12T11:00:00Z",
        paidAt: "2026-10-12T20:59:59Z",
      },
      {
        id: "analytics-paid-outside-range",
        payment: "success",
        fulfillment: "delivered",
        amountPaid: 9000,
        createdAt: "2026-10-12T12:00:00Z",
        paidAt: "2026-10-12T21:00:00Z",
      },
      {
        id: "analytics-before-range",
        payment: "failed",
        fulfillment: "awaiting_payment",
        amountPaid: 0,
        createdAt: "2026-10-09T20:59:59Z",
      },
      {
        id: "analytics-after-range",
        payment: "failed",
        fulfillment: "awaiting_payment",
        amountPaid: 0,
        createdAt: "2026-10-12T21:00:00Z",
      },
    ];

    for (const order of orders) {
      await sql.query(
        `INSERT INTO store_orders (
           id, payment_reference, contact, lines, subtotal_kes, total_kes,
           amount_due_kes, amount_paid_kes, payment_status, fulfillment_status,
           created_at, paid_at
         )
         VALUES ($1, $2, '{}'::jsonb, '[]'::jsonb, 10000, 10000,
           10000, $3, $4, $5, $6, $7)`,
        [
          order.id,
          `ref-${order.id}`,
          order.amountPaid,
          order.payment,
          order.fulfillment,
          order.createdAt,
          order.paidAt ?? null,
        ],
      );
      if (order.assigned) {
        await sql.query(
          `INSERT INTO store_delivery_assignments (
             order_id, rider_id, slot_id, updated_by
           ) VALUES ($1, 'analytics-rider', 'analytics-slot', 'admin@example.test')`,
          [order.id],
        );
      }
    }

    await sql.query(
      `INSERT INTO store_quote_requests (id, name, phone, status, created_at)
       VALUES
         ('analytics-quote-new', 'Synthetic Quote', '+254700000000', 'new', '2026-10-10T00:00:00Z'),
         ('analytics-quote-won', 'Synthetic Quote', '+254700000001', 'won', '2026-10-12T20:59:59Z'),
         ('analytics-quote-outside', 'Synthetic Quote', '+254700000002', 'closed', '2026-10-12T21:00:00Z')`,
    );

    const result = await getAdminAnalytics(range, "admin@example.test");
    assert.deepEqual(result.range, { ...range, timeZone: "Africa/Nairobi" });
    assert.equal(result.paidOrders, 3);
    assert.equal(result.paidRevenueKes, 9500);
    assert.equal(result.ordersInRange, 7);
    assert.deepEqual(result.payments, {
      initializing: 1,
      pending: 1,
      failed: 1,
      attention: 3,
    });
    assert.deepEqual(result.fulfillment, {
      awaiting_payment: 3,
      proof: 1,
      change: 0,
      approved: 0,
      production: 0,
      check: 0,
      out: 2,
      delivered: 1,
    });
    assert.deepEqual(result.dispatch, {
      outForDelivery: 2,
      delivered: 1,
      assigned: 1,
      awaitingAssignment: 1,
    });
    assert.deepEqual(result.quoteRequests, {
      total: 2,
      statuses: { new: 1, contacted: 0, quoted: 0, won: 1, closed: 0 },
    });

    const empty = await getAdminAnalytics(
      { startDate: "2026-09-01", endDate: "2026-09-02" },
      "admin@example.test",
    );
    assert.equal(empty.paidOrders, 0);
    assert.equal(empty.paidRevenueKes, 0);
    assert.equal(empty.ordersInRange, 0);
    assert.equal(empty.dispatch.awaitingAssignment, 0);
    assert.equal(empty.quoteRequests.total, 0);

    await assert.rejects(
      getAdminAnalytics(range, "unauthorized@example.test"),
      /not allowed/i,
    );
    assert.equal(
      analyticsRangeSchema.safeParse({ startDate: "2025-11-01", endDate: "2026-11-01" }).success,
      false,
    );
    assert.equal(
      analyticsRangeSchema.safeParse({ startDate: "2026-12-01", endDate: "2026-12-03" }).success,
      false,
    );
  } finally {
    await vite.close();
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previousAdminEmails;
  }
});
