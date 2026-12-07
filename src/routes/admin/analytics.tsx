import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AdminErrorBanner, AdminKpiCard, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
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
  const [range, setRange] = useState<AnalyticsRange>(getDefaultAnalyticsRange);
  const [activeDays, setActiveDays] = useState<7 | 30 | 90 | null>(30);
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

  function applyPreset(days: 7 | 30 | 90) {
    const endDate = getNairobiToday();
    const nextRange = {
      startDate: shiftCalendarDate(endDate, 1 - days),
      endDate,
    };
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

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Touch Line Ltd · operations"
        title="Operational analytics"
        subtitle="Bounded summary of paid revenue, payment follow-up, fulfilment stages, and quote requests."
        onRefresh={() => void loadRange(range)}
        refreshing={loading}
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
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              disabled={loading}
              aria-pressed={activeDays === days}
              onClick={() => applyPreset(days)}
              className={cn(
                "min-h-10 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:opacity-60 sm:text-sm",
                activeDays === days
                  ? "border-ink bg-ink text-cream"
                  : "border-line bg-paper text-ink-soft hover:border-brass hover:text-ink",
              )}
            >
              Last {days} days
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
