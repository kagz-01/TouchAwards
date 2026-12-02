import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("admin order pagination and quote offers work against the app's PGlite schema", async () => {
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
    const payments = await vite.ssrLoadModule("/src/lib/payments/service.server.ts");
    const quotes = await vite.ssrLoadModule("/src/lib/quotes/service.server.ts");
    const delivery = await vite.ssrLoadModule("/src/lib/delivery/service.server.ts");
    const pricing = await vite.ssrLoadModule("/src/lib/pricing.ts");
    const { checkoutInputSchema } = await vite.ssrLoadModule("/src/lib/payments/input.ts");
    const sql = await getSql();
    const ids = [
      "00000000-0000-4000-8000-000000000001",
      "00000000-0000-4000-8000-000000000002",
      "00000000-0000-4000-8000-000000000003",
    ];

    for (let index = 0; index < ids.length; index += 1) {
      const id = ids[index];
      await sql.query(
        `INSERT INTO store_orders (
           id, payment_reference, contact, lines, subtotal_kes, total_kes,
           amount_due_kes, payment_status, fulfillment_status
         )
         VALUES ($1, $2, $3::jsonb, '[]'::jsonb, 1000, 1000, 1000, 'success', $4)`,
        [
          id,
          `TA-${id}`,
          JSON.stringify({
            name: `Synthetic Recipient ${index}`,
            email: `test${index}@example.test`,
          }),
          index === 1 ? "out" : "proof",
        ],
      );
      await sql.query(
        `INSERT INTO store_payments (id, order_id, reference, amount_kes, status)
         VALUES ($1, $2, $3, 1000, 'success')`,
        [`payment-${id}`, id, `pay-${id}`],
      );
    }

    const firstPage = await payments.getAdminPayments("admin@example.test", {
      offset: 0,
      limit: 2,
      filter: "all",
      query: "",
    });
    const secondPage = await payments.getAdminPayments("admin@example.test", {
      offset: 2,
      limit: 2,
      filter: "all",
      query: "",
    });
    const search = await payments.getAdminPayments("admin@example.test", {
      offset: 0,
      limit: 10,
      filter: "proof",
      query: "Synthetic Recipient 2",
    });

    assert.equal(firstPage.records.length, 2);
    assert.equal(firstPage.totalCount, 3);
    assert.equal(firstPage.hasMore, true);
    assert.equal(secondPage.records.length, 1);
    assert.equal(secondPage.hasMore, false);
    assert.equal(search.totalCount, 1);
    assert.equal(search.records[0].contact.name, "Synthetic Recipient 2");
    await assert.rejects(
      payments.getAdminPayments("unauthorized@example.test", {
        offset: 0,
        limit: 10,
        filter: "all",
        query: "",
      }),
      /not allowed/i,
    );

    const quoteId = "QT-00000000-0000-4000-8000-000000000004";
    await sql.query("INSERT INTO store_quote_requests (id, name, phone) VALUES ($1, $2, $3)", [
      quoteId,
      "Synthetic Quote",
      "+254700000001",
    ]);
    await quotes.saveAdminQuoteOffer(
      {
        quoteId,
        totalKes: 25000,
        notes: "Synthetic test offer",
        validUntil: "2026-12-31",
      },
      "admin@example.test",
    );
    await quotes.updateAdminQuoteStatus({ quoteId, status: "contacted" }, "admin@example.test");
    await quotes.updateAdminQuoteStatus({ quoteId, status: "quoted" }, "admin@example.test");
    const savedQuote = (await quotes.getAdminQuoteRequests("admin@example.test")).find(
      (quote) => quote.id === quoteId,
    );
    assert.equal(savedQuote?.offers.length, 1);
    assert.equal(savedQuote?.offers[0].totalKes, 25000);
    assert.equal(savedQuote?.status, "quoted");

    assert.deepEqual(pricing.priceCheckoutTotals({ total: 60000, dueNow: 30000 }, 450), {
      total: 60450,
      dueNow: 30450,
    });
    const checkoutInput = {
      lines: [
        {
          id: "synthetic-line",
          slug: "synthetic-award",
          qty: 1,
          engraving: { lines: ["", "", ""], font: "classic" },
          names: [],
          addons: [],
        },
      ],
      contact: {
        name: "Synthetic Customer",
        phone: "+254700000000",
        email: "customer@example.test",
        company: "",
        kra: "",
        place: "nairobi",
        town: "Nairobi",
        eventDate: "",
        note: "",
      },
      code: "",
      acknowledgedTiming: false,
    };
    assert.equal(checkoutInputSchema.safeParse(checkoutInput).success, false);
    assert.equal(
      checkoutInputSchema.safeParse({
        ...checkoutInput,
        deliverySlotId: "00000000-0000-4000-8000-000000000006",
      }).success,
      true,
    );
    assert.equal(
      checkoutInputSchema.safeParse({
        ...checkoutInput,
        contact: { ...checkoutInput.contact, place: "pickup" },
      }).success,
      true,
    );
    assert.equal(
      checkoutInputSchema.safeParse({
        ...checkoutInput,
        contact: { ...checkoutInput.contact, place: "pickup" },
        deliverySlotId: "00000000-0000-4000-8000-000000000006",
      }).success,
      false,
    );
    const rider = await delivery.saveAdminDeliveryRider(
      { name: "Synthetic Rider", phone: "+254700000002" },
      "admin@example.test",
    );
    const slot = await delivery.saveAdminDeliverySlot(
      {
        name: "Morning",
        startHour: 9,
        endHour: 13,
        extraFeeKes: 450,
        places: ["nairobi"],
        isActive: true,
      },
      "admin@example.test",
    );
    const nairobiWindows = await delivery.getCheckoutDeliverySlots({ place: "nairobi" });
    const upcountryWindows = await delivery.getCheckoutDeliverySlots({ place: "upcountry" });
    assert.equal(
      nairobiWindows.some((window) => window.id === slot.id),
      true,
    );
    assert.equal(nairobiWindows.find((window) => window.id === slot.id)?.extra_fee_kes, 450);
    assert.equal(
      upcountryWindows.some((window) => window.id === slot.id),
      false,
    );
    await assert.rejects(
      delivery.saveAdminDeliveryRider(
        { name: "Unauthorized Rider", phone: "+254700000003" },
        "unauthorized@example.test",
      ),
      /not allowed/i,
    );

    const deliveryOrderId = "00000000-0000-4000-8000-000000000005";
    await sql.query(
      `INSERT INTO store_orders (
         id, payment_reference, contact, lines, subtotal_kes, total_kes,
         amount_due_kes, amount_paid_kes, payment_status, fulfillment_status,
         delivery_slot_id, delivery_slot_name, delivery_fee_kes
       )
       VALUES ($1, $2, $3::jsonb, '[]'::jsonb, 20000, 20450, 20450, 20450,
         'success', 'check', $4, 'Morning', 450)`,
      [
        deliveryOrderId,
        `TA-${deliveryOrderId}`,
        JSON.stringify({
          name: "Synthetic Delivery Recipient",
          phone: "+254700000004",
          place: "nairobi",
          town: "Nairobi",
        }),
        slot.id,
      ],
    );
    await delivery.saveAdminDeliverySlot(
      {
        id: slot.id,
        name: "Morning",
        startHour: 9,
        endHour: 13,
        extraFeeKes: 450,
        places: ["nairobi"],
        isActive: false,
      },
      "admin@example.test",
    );
    assert.equal(
      (await delivery.getCheckoutDeliverySlots({ place: "nairobi" })).some(
        (window) => window.id === slot.id,
      ),
      false,
    );
    await assert.rejects(
      payments.updateAdminOrderStatus(
        { orderId: deliveryOrderId, status: "out" },
        "admin@example.test",
      ),
      /assign an active rider/i,
    );
    await delivery.assignAdminDeliveryOrder(
      { orderId: deliveryOrderId, riderId: rider.id, notes: "Ring on arrival" },
      "admin@example.test",
    );
    await payments.updateAdminOrderStatus(
      { orderId: deliveryOrderId, status: "out" },
      "admin@example.test",
    );
    const deliveryWorkspace = await delivery.getAdminDeliveryWorkspace("admin@example.test");
    const assignedOrder = deliveryWorkspace.orders.find((order) => order.id === deliveryOrderId);
    assert.equal(assignedOrder?.assigned_rider, "Synthetic Rider");
    assert.equal(assignedOrder?.delivery_slot_name, "Morning");
    assert.equal(assignedOrder?.delivery_fee_kes, 450);
    assert.equal(assignedOrder?.delivery_notes, "Ring on arrival");

    const legacyDeliveryOrderId = "00000000-0000-4000-8000-000000000006";
    await sql.query(
      `INSERT INTO store_orders (
         id, payment_reference, contact, lines, subtotal_kes, total_kes,
         amount_due_kes, amount_paid_kes, payment_status, fulfillment_status
       )
       VALUES ($1, $2, $3::jsonb, '[]'::jsonb, 1000, 1000, 1000, 1000,
         'success', 'check')`,
      [
        legacyDeliveryOrderId,
        `TA-${legacyDeliveryOrderId}`,
        JSON.stringify({ name: "Legacy Delivery", place: "upcountry" }),
      ],
    );
    await payments.updateAdminOrderStatus(
      { orderId: legacyDeliveryOrderId, status: "out" },
      "admin@example.test",
    );
  } finally {
    await vite.close();
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = previousAdminEmails;
  }
});
