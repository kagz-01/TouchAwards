import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { getSql } from "@/lib/db";
import { analyticsRangeSchema, ANALYTICS_TIME_ZONE, shiftCalendarDate } from "./input";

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

export type DailyTrendPoint = {
  date: string;
  label: string;
  orders: number;
  paidOrders: number;
  revenueKes: number;
  quotes: number;
};

export type TopAwardRow = {
  slug: string;
  units: number;
  orderCount: number;
  revenueKes: number;
};

function assertAdminEmail(adminActor: AdminActor) {
  if (!authorizeAdminActor(adminActor)) {
    throw new Error("You are not allowed to view admin analytics.");
  }
}

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat("en-KE", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export async function getAdminAnalytics(rawRange: unknown, adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const range = analyticsRangeSchema.parse(rawRange);
  const sql = await getSql();
  const isRollingHours = typeof range.hours === "number" && range.hours > 0;
  const dateParams = isRollingHours ? [range.hours] : [range.startDate, range.endDate];
  const localStart = isRollingHours
    ? "(now() - ($1::int * interval '1 hour'))"
    : "($1::date::timestamp AT TIME ZONE 'Africa/Nairobi')";
  const localEnd = isRollingHours
    ? "now()"
    : "(($2::date + 1)::timestamp AT TIME ZONE 'Africa/Nairobi')";
  const bucketExpr = isRollingHours
    ? "to_char(created_at AT TIME ZONE 'Africa/Nairobi', 'YYYY-MM-DD HH24')"
    : "(created_at AT TIME ZONE 'Africa/Nairobi')::date::text";
  const paidBucketExpr = isRollingHours
    ? "to_char(paid_at AT TIME ZONE 'Africa/Nairobi', 'YYYY-MM-DD HH24')"
    : "(paid_at AT TIME ZONE 'Africa/Nairobi')::date::text";

  const [
    paidRows,
    orderBuckets,
    quoteBuckets,
    dailyOrderRows,
    dailyPaidRows,
    dailyQuoteRows,
    inRangeOrderLines,
    reviewRows,
    catalogRows,
    auditRows,
  ] = await Promise.all([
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
    sql.query<{ day: string; orders: number }>(
      `SELECT ${bucketExpr} AS day,
              count(*)::int AS orders
       FROM store_orders
       WHERE created_at >= ${localStart}
         AND created_at < ${localEnd}
       GROUP BY 1`,
      dateParams,
    ),
    sql.query<{ day: string; paid_orders: number; revenue_kes: number }>(
      `SELECT ${paidBucketExpr} AS day,
              count(*)::int AS paid_orders,
              COALESCE(sum(amount_paid_kes), 0)::int AS revenue_kes
       FROM store_orders
       WHERE payment_status = 'success'
         AND paid_at >= ${localStart}
         AND paid_at < ${localEnd}
       GROUP BY 1`,
      dateParams,
    ),
    sql.query<{ day: string; quotes: number }>(
      `SELECT ${bucketExpr} AS day,
              count(*)::int AS quotes
       FROM store_quote_requests
       WHERE created_at >= ${localStart}
         AND created_at < ${localEnd}
       GROUP BY 1`,
      dateParams,
    ),
    sql.query<{ total_kes: number; payment_status: string; lines: unknown }>(
      `SELECT total_kes, payment_status, lines
       FROM store_orders
       WHERE created_at >= ${localStart}
         AND created_at < ${localEnd}
       ORDER BY created_at DESC
       LIMIT 300`,
      dateParams,
    ),
    sql.query<{ status: string; total: number }>(
      `SELECT status, count(*)::int AS total
       FROM store_customer_reviews
       GROUP BY status`,
    ),
    sql.query<{ published: boolean; total: number }>(
      `SELECT is_published AS published, count(*)::int AS total
       FROM catalog_products
       GROUP BY is_published`,
    ),
    sql.query<{
      product_slug: string;
      event_type: string;
      actor_email: string;
      details: Record<string, unknown>;
      created_at: string;
    }>(
      `SELECT product_slug, event_type, actor_email, details, created_at::text AS created_at
       FROM catalog_admin_events
       ORDER BY created_at DESC
       LIMIT 8`,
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

  const orderMap = new Map(dailyOrderRows.map((r) => [r.day, r.orders]));
  const paidMap = new Map(
    dailyPaidRows.map((r) => [r.day, { paidOrders: r.paid_orders, revenueKes: r.revenue_kes }]),
  );
  const quoteMap = new Map(dailyQuoteRows.map((r) => [r.day, r.quotes]));
  const dailySeries: DailyTrendPoint[] = [];
  if (isRollingHours && range.hours) {
    const nowMs = Date.now() + 3 * 3600_000; // Africa/Nairobi is constant UTC+3
    for (let offset = range.hours - 1; offset >= 0; offset -= 1) {
      const d = new Date(nowMs - offset * 3600_000);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, "0");
      const day = String(d.getUTCDate()).padStart(2, "0");
      const hh = String(d.getUTCHours()).padStart(2, "0");
      const key = `${y}-${m}-${day} ${hh}`;
      const paid = paidMap.get(key);
      dailySeries.push({
        date: key,
        label: `${hh}:00`,
        orders: orderMap.get(key) ?? 0,
        paidOrders: paid?.paidOrders ?? 0,
        revenueKes: paid?.revenueKes ?? 0,
        quotes: quoteMap.get(key) ?? 0,
      });
    }
  } else {
    let cursor = range.startDate;
    let guard = 0;
    while (cursor <= range.endDate && guard < 400) {
      const paid = paidMap.get(cursor);
      dailySeries.push({
        date: cursor,
        label: formatDayLabel(cursor),
        orders: orderMap.get(cursor) ?? 0,
        paidOrders: paid?.paidOrders ?? 0,
        revenueKes: paid?.revenueKes ?? 0,
        quotes: quoteMap.get(cursor) ?? 0,
      });
      cursor = shiftCalendarDate(cursor, 1);
      guard += 1;
    }
  }

  const awardMap = new Map<string, { units: number; orderCount: number; revenueKes: number }>();
  for (const order of inRangeOrderLines) {
    if (!Array.isArray(order.lines) || order.lines.length === 0) continue;
    const seenSlugs = new Set<string>();
    const totalUnitsInOrder = order.lines.reduce((sum, raw) => {
      const q =
        raw && typeof raw === "object" && typeof (raw as { qty?: unknown }).qty === "number"
          ? Math.max(1, (raw as { qty: number }).qty)
          : 1;
      return sum + q;
    }, 0);
    for (const raw of order.lines) {
      if (!raw || typeof raw !== "object") continue;
      const slug =
        typeof (raw as { slug?: unknown }).slug === "string" ? (raw as { slug: string }).slug : "";
      if (!slug) continue;
      const qty =
        typeof (raw as { qty?: unknown }).qty === "number"
          ? Math.max(1, (raw as { qty: number }).qty)
          : 1;
      const share =
        totalUnitsInOrder > 0 ? Math.round((order.total_kes * qty) / totalUnitsInOrder) : 0;
      const entry = awardMap.get(slug) ?? { units: 0, orderCount: 0, revenueKes: 0 };
      entry.units += qty;
      if (!seenSlugs.has(slug)) {
        entry.orderCount += 1;
        seenSlugs.add(slug);
      }
      entry.revenueKes += share;
      awardMap.set(slug, entry);
    }
  }
  const topAwards: TopAwardRow[] = Array.from(awardMap.entries())
    .map(([slug, stats]) => ({ slug, ...stats }))
    .sort((a, b) => b.revenueKes - a.revenueKes || b.units - a.units)
    .slice(0, 6);

  const reviews = {
    pending: reviewRows.find((r) => r.status === "pending")?.total ?? 0,
    approved: reviewRows.find((r) => r.status === "approved")?.total ?? 0,
    total: reviewRows.reduce((s, r) => s + r.total, 0),
  };
  const catalog = {
    published: catalogRows.find((r) => r.published)?.total ?? 0,
    hidden: catalogRows.find((r) => !r.published)?.total ?? 0,
    total: catalogRows.reduce((s, r) => s + r.total, 0),
  };

  let telemetry = {
    liveNow: {
      activeSessions: 0,
      activeVisitors: [] as { sessionId: string; city: string; country: string; path: string }[],
    },
    funnel: {
      visits: 0,
      uniqueShoppers: 0,
      productViews: 0,
      cartAdds: 0,
      checkoutStarts: 0,
    },
    topViewed: [] as { slug: string; views: number; cartAdds: number }[],
    topCities: [] as { city: string; country: string; sessions: number }[],
    devices: { mobile: 0, desktop: 0, tablet: 0 },
    abandonedCarts: {
      abandonedSessions: 0,
      dropOffRate: 0,
      estimatedValueKes: 0,
    },
  };

  try {
    const [activeRows, funnelRows, viewedRows, cityRows, deviceRows, checkoutStatRows] =
      await Promise.all([
        sql.query<{ session_id: string; city: string; country: string; path: string }>(
          `SELECT DISTINCT ON (session_id) session_id, city, country, path
         FROM store_telemetry_events
         WHERE created_at >= now() - interval '15 minutes'
         ORDER BY session_id, created_at DESC
         LIMIT 20`,
        ),
        sql.query<{
          visits: number;
          unique_shoppers: number;
          product_views: number;
          cart_adds: number;
          checkout_starts: number;
        }>(
          `SELECT
           count(*) FILTER (WHERE event_type = 'page_view')::int AS visits,
           count(DISTINCT session_id)::int AS unique_shoppers,
           count(*) FILTER (WHERE event_type = 'product_view')::int AS product_views,
           count(*) FILTER (WHERE event_type = 'cart_add')::int AS cart_adds,
           count(*) FILTER (WHERE event_type = 'checkout_start')::int AS checkout_starts
         FROM store_telemetry_events
         WHERE created_at >= ${localStart}
           AND created_at < ${localEnd}`,
          dateParams,
        ),
        sql.query<{ slug: string; views: number; cart_adds: number }>(
          `SELECT product_slug AS slug,
                count(*) FILTER (WHERE event_type = 'product_view')::int AS views,
                count(*) FILTER (WHERE event_type = 'cart_add')::int AS cart_adds
         FROM store_telemetry_events
         WHERE product_slug <> ''
           AND created_at >= ${localStart}
           AND created_at < ${localEnd}
         GROUP BY product_slug
         ORDER BY views DESC, cart_adds DESC
         LIMIT 6`,
          dateParams,
        ),
        sql.query<{ city: string; country: string; sessions: number }>(
          `SELECT city, country, count(DISTINCT session_id)::int AS sessions
         FROM store_telemetry_events
         WHERE city <> ''
           AND created_at >= ${localStart}
           AND created_at < ${localEnd}
         GROUP BY city, country
         ORDER BY sessions DESC
         LIMIT 6`,
          dateParams,
        ),
        sql.query<{ device: string; sessions: number }>(
          `SELECT device, count(DISTINCT session_id)::int AS sessions
         FROM store_telemetry_events
         WHERE created_at >= ${localStart}
           AND created_at < ${localEnd}
         GROUP BY device`,
          dateParams,
        ),
        sql.query<{ cart_sessions: number; checkout_est_kes: number }>(
          `SELECT
           count(DISTINCT session_id) FILTER (WHERE event_type IN ('cart_add', 'checkout_start'))::int AS cart_sessions,
           COALESCE(
             max((meta->>'totalKes')::int) FILTER (WHERE event_type = 'checkout_start'),
             0
           )::int AS checkout_est_kes
         FROM store_telemetry_events
         WHERE created_at >= ${localStart}
           AND created_at < ${localEnd}
           AND created_at < now() - interval '15 minutes'`,
          dateParams,
        ),
      ]);

    const f = funnelRows[0];
    const cartSessions = checkoutStatRows[0]?.cart_sessions ?? 0;
    const abandonedSessions = Math.max(0, cartSessions - (paidRows[0]?.paid_orders ?? 0));
    const dropOffRate = cartSessions > 0 ? Math.round((abandonedSessions / cartSessions) * 100) : 0;

    telemetry = {
      liveNow: {
        activeSessions: activeRows.length,
        activeVisitors: activeRows.slice(0, 6).map((r) => ({
          sessionId: r.session_id,
          city: r.city,
          country: r.country,
          path: r.path,
        })),
      },
      funnel: {
        visits: f?.visits ?? 0,
        uniqueShoppers: f?.unique_shoppers ?? 0,
        productViews: f?.product_views ?? 0,
        cartAdds: f?.cart_adds ?? 0,
        checkoutStarts: f?.checkout_starts ?? 0,
      },
      topViewed: viewedRows.map((row) => ({
        slug: row.slug,
        views: row.views,
        cartAdds: row.cart_adds,
      })),
      topCities: cityRows,
      devices: {
        mobile: deviceRows.find((d) => d.device === "mobile")?.sessions ?? 0,
        desktop: deviceRows.find((d) => d.device === "desktop")?.sessions ?? 0,
        tablet: deviceRows.find((d) => d.device === "tablet")?.sessions ?? 0,
      },
      abandonedCarts: {
        abandonedSessions,
        dropOffRate,
        estimatedValueKes: abandonedSessions > 0 ? (checkoutStatRows[0]?.checkout_est_kes ?? 0) : 0,
      },
    };
  } catch {
    // Telemetry table optional when schema predates 0011
  }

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
    dailySeries,
    topAwards,
    reviews,
    catalog,
    telemetry,
    recentEvents: auditRows.map((row) => ({
      productSlug: row.product_slug,
      eventType: row.event_type,
      actorEmail: row.actor_email,
      name: typeof row.details?.name === "string" ? row.details.name : row.product_slug,
      createdAt: row.created_at,
    })),
  };
}
