import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { OrdersTrendChart, ProductionFunnel } from "@/components/admin-charts";
import { AdminErrorBanner, AdminKpiCard, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import {
  getDefaultAnalyticsRange,
  getNairobiToday,
  MAX_ANALYTICS_RANGE_DAYS,
  shiftCalendarDate,
  analyticsRangeSchema,
  type AnalyticsRange,
} from "@/lib/analytics/input";
import { getAdminAnalytics } from "@/lib/analytics/functions";
import { cn, kes } from "@/lib/utils";

type Analytics = Awaited<ReturnType<typeof getAdminAnalytics>>;

const fulfillmentLabels: Record<keyof Analytics["fulfillment"], string> = {
  awaiting_payment: "Awaiting payment",
  proof: "Proof review",
  change: "Changes requested",
  approved: "Approved",
  production: "In production",
  check: "Quality check",
  out: "Out for delivery",
  delivered: "Delivered",
};

const quoteLabels: Record<keyof Analytics["quoteRequests"]["statuses"], string> = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quoted",
  won: "Won",
  closed: "Closed",
};

export const Route = createFileRoute("/admin/analytics")({
  component: AdminAnalyticsPage,
  head: () => ({
    meta: [
      { title: "Operational analytics · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function formatRangeDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

function AdminAnalyticsPage() {
  const { products } = useCatalog();
  const [range, setRange] = useState<AnalyticsRange>(getDefaultAnalyticsRange);
  const [activeDays, setActiveDays] = useState<1 | 7 | 30 | 90 | null>(30);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const loadRange = useCallback(async (nextRange: AnalyticsRange) => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const result = await getAdminAnalytics({ data: nextRange });
      if (currentRequestId === requestId.current) setAnalytics(result);
    } catch (reason) {
      if (currentRequestId !== requestId.current) return;
      setError(
        reason instanceof Error ? reason.message : "Operational analytics could not be loaded.",
      );
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRange(range);
    // Load the initial range only; later changes are applied from the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadRange]);

  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = analyticsRangeSchema.safeParse(range);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Choose a valid date range.");
      return;
    }
    setActiveDays(null);
    void loadRange(parsed.data);
  }

  function applyPreset(days: 1 | 7 | 30 | 90) {
    const endDate = getNairobiToday();
    const nextRange: AnalyticsRange =
      days === 1
        ? { startDate: endDate, endDate, hours: 24 }
        : { startDate: shiftCalendarDate(endDate, 1 - days), endDate };
    setActiveDays(days);
    setRange(nextRange);
    void loadRange(nextRange);
  }

  const today = getNairobiToday();
  const earliestDate = shiftCalendarDate(today, 1 - MAX_ANALYTICS_RANGE_DAYS);
  const hasActivity = Boolean(
    analytics &&
    (analytics.ordersInRange > 0 || analytics.paidOrders > 0 || analytics.quoteRequests.total > 0),
  );

  function exportAnalyticsCsv() {
    if (!analytics) return;
    const rows: string[][] = [
      ["Section", "Metric", "Value", "Detail"],
      [
        "Range",
        "Window",
        `${analytics.range.startDate} to ${analytics.range.endDate}`,
        analytics.range.timeZone,
      ],
      ["Paid", "Paid orders", String(analytics.paidOrders), ""],
      ["Paid", "Paid revenue KES", String(analytics.paidRevenueKes), "KES"],
      ["Orders", "Created in range", String(analytics.ordersInRange), ""],
      ["Quotes", "Total requests", String(analytics.quoteRequests.total), ""],
      ...analytics.dailySeries.map((day) => [
        "Daily",
        day.date,
        `${day.orders} orders (${day.paidOrders} paid)`,
        `KES ${day.revenueKes}`,
      ]),
      ...analytics.topAwards.map((award) => [
        "Top Awards",
        getProduct(award.slug, products)?.name ?? award.slug,
        `${award.units} pcs (${award.orderCount} orders)`,
        `KES ${award.revenueKes}`,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `touchawards-analytics-${analytics.range.startDate}-to-${analytics.range.endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const funnelSteps = analytics
    ? [
        { step: "Orders created", count: analytics.ordersInRange },
        {
          step: "Paystack confirmed",
          count: Math.max(0, analytics.ordersInRange - analytics.payments.attention),
        },
        {
          step: "Proof approved / Workshop",
          count:
            analytics.fulfillment.approved +
            analytics.fulfillment.production +
            analytics.fulfillment.check +
            analytics.fulfillment.out +
            analytics.fulfillment.delivered,
        },
        {
          step: "Dispatched / Delivered",
          count: analytics.fulfillment.out + analytics.fulfillment.delivered,
        },
      ]
    : [];

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Touch Line Ltd · operations"
        title="Operational analytics"
        subtitle="Bounded summary of paid revenue, payment follow-up, fulfilment stages, quote requests, and top ordered awards."
        onRefresh={() => void loadRange(range)}
        refreshing={loading}
        actions={
          <button
            type="button"
            disabled={!analytics}
            onClick={exportAnalyticsCsv}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold text-ink hover:border-brass disabled:opacity-50"
          >
            <Download className="size-3.5 text-brass-deep" />
            Export CSV
          </button>
        }
      />

      <section
        aria-label="Analytics date range"
        className="rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
      >
        <form onSubmit={applyRange} className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Start date
              <input
                type="date"
                required
                min={earliestDate}
                max={range.endDate || today}
                value={range.startDate}
                onChange={(event) =>
                  setRange((current) => ({ ...current, startDate: event.target.value }))
                }
                className="min-h-11 rounded-xl border border-line bg-paper px-3 text-ink focus:border-brass focus:outline-2 focus:outline-brass"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              End date
              <input
                type="date"
                required
                min={range.startDate || earliestDate}
                max={today}
                value={range.endDate}
                onChange={(event) =>
                  setRange((current) => ({ ...current, endDate: event.target.value }))
                }
                className="min-h-11 rounded-xl border border-line bg-paper px-3 text-ink focus:border-brass focus:outline-2 focus:outline-brass"
              />
            </label>
          </div>
          <Button type="submit" className="rounded-xl" disabled={loading}>
            {loading ? "Updating…" : "Apply date range"}
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs text-ink-soft">Quick ranges:</span>
          {([1, 7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              disabled={loading}
              aria-pressed={activeDays === days}
              onClick={() => applyPreset(days)}
              className={cn(
                "min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:opacity-60",
                activeDays === days
                  ? "border-[#1b0d0f] bg-[#1b0d0f] text-white"
                  : "border-line bg-paper text-ink-soft hover:border-brass hover:text-ink",
              )}
            >
              {days === 1 ? "Last 24 hours" : `Last ${days} days`}
            </button>
          ))}
          <span className="text-xs text-stone">Max {MAX_ANALYTICS_RANGE_DAYS} days</span>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Dates use {analytics?.range.timeZone ?? "Africa/Nairobi"} time. Payments are grouped by
          payment date; order and quote statuses show their current state for records created in
          this range.
        </p>
      </section>

      {analytics ? (
        <p className="text-sm text-ink-soft">
          Reporting {formatRangeDate(analytics.range.startDate)} –{" "}
          {formatRangeDate(analytics.range.endDate)} ({analytics.range.timeZone})
        </p>
      ) : null}
      {loading ? (
        <p className="text-sm text-stone" role="status">
          Loading operational totals…
        </p>
      ) : null}
      <AdminErrorBanner error={error} />

      {!loading && !error && analytics ? (
        <>
          {!hasActivity ? (
            <p className="rounded-2xl border border-line bg-cream p-5 text-sm text-ink-soft">
              No order or quote activity was recorded in this date range. The totals below are zero.
            </p>
          ) : null}

          <section aria-label="Paid order totals" className="grid gap-3 sm:grid-cols-2">
            <AdminKpiCard
              label="Paid revenue"
              value={kes(analytics.paidRevenueKes)}
              hint="KES received"
            />
            <AdminKpiCard
              label="Paid orders"
              value={analytics.paidOrders}
              hint="Paid during this range"
            />
          </section>

          <section aria-label="Visual trends" className="grid gap-5 xl:grid-cols-3">
            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border) xl:col-span-2">
              <h2 className="mb-1 font-display text-xl">Daily orders &amp; quotes</h2>
              <p className="mb-3 text-xs text-ink-soft">
                First-party trend across {formatRangeDate(analytics.range.startDate)} –{" "}
                {formatRangeDate(analytics.range.endDate)}
              </p>
              <OrdersTrendChart data={analytics.dailySeries} />
            </div>
            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <h2 className="mb-1 font-display text-xl">Fulfilment funnel</h2>
              <p className="mb-4 text-xs text-ink-soft">Progression across active stages</p>
              <ProductionFunnel steps={funnelSteps} />
            </div>
          </section>

          {analytics.topAwards.length > 0 ? (
            <section aria-labelledby="top-awards-heading">
              <SectionHeading
                id="top-awards-heading"
                title="Top ordered awards"
                detail="Ranked by order value in selected range"
              />
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {analytics.topAwards.map((item) => {
                  const product = getProduct(item.slug, products);
                  return (
                    <div
                      key={item.slug}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-cream p-3.5 shadow-(--shadow-border)"
                    >
                      {product?.image ? (
                        <img
                          src={product.image}
                          alt=""
                          className="size-12 shrink-0 rounded-xl bg-paper object-contain p-1"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">
                          {product?.name ?? item.slug}
                        </p>
                        <p className="font-mono text-xs text-stone">
                          {item.units} pcs · {item.orderCount} orders
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                        {kes(item.revenueKes)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="payment-status-heading" className="mt-3">
            <SectionHeading
              id="payment-status-heading"
              title="Payment follow-up"
              detail={`${analytics.ordersInRange} orders created during the selected range`}
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <AdminKpiCard
                label="Failed"
                value={analytics.payments.failed}
                hint="Current order status"
              />
              <AdminKpiCard
                label="Pending"
                value={analytics.payments.pending}
                hint="Current order status"
              />
              <AdminKpiCard
                label="Initializing"
                value={analytics.payments.initializing}
                hint="Current order status"
              />
            </div>
          </section>

          <section aria-labelledby="fulfillment-heading" className="mt-3">
            <SectionHeading
              id="fulfillment-heading"
              title="Fulfilment & dispatch"
              detail="Current fulfilment state for orders created in this range"
            />
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {(Object.keys(fulfillmentLabels) as (keyof Analytics["fulfillment"])[]).map(
                (status) => (
                  <AdminKpiCard
                    key={status}
                    label={fulfillmentLabels[status]}
                    value={analytics.fulfillment[status]}
                  />
                ),
              )}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <AdminKpiCard label="Out for delivery" value={analytics.dispatch.outForDelivery} />
              <AdminKpiCard label="Dispatch assigned" value={analytics.dispatch.assigned} />
              <AdminKpiCard
                label="Awaiting assignment"
                value={analytics.dispatch.awaitingAssignment}
              />
            </div>
          </section>

          <section aria-labelledby="quote-requests-heading" className="mt-3">
            <SectionHeading
              id="quote-requests-heading"
              title="Quote requests"
              detail="Requests received during the selected range"
            />
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
              {(Object.keys(quoteLabels) as (keyof Analytics["quoteRequests"]["statuses"])[]).map(
                (status) => (
                  <AdminKpiCard
                    key={status}
                    label={quoteLabels[status]}
                    value={analytics.quoteRequests.statuses[status]}
                  />
                ),
              )}
            </div>
            <p className="mt-3 text-sm text-ink-soft">
              Total quote requests: {analytics.quoteRequests.total}
            </p>
          </section>
        </>
      ) : null}
    </div>
  );
}

function SectionHeading({ id, title, detail }: { id: string; title: string; detail: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id={id} className="font-display text-2xl">
        {title}
      </h2>
      <p className="text-sm text-ink-soft">{detail}</p>
    </div>
  );
}
