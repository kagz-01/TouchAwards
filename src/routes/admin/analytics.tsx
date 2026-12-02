import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Eyebrow } from "@/components/ui";
import {
  getDefaultAnalyticsRange,
  getNairobiToday,
  MAX_ANALYTICS_RANGE_DAYS,
  shiftCalendarDate,
  analyticsRangeSchema,
  type AnalyticsRange,
} from "@/lib/analytics/input";
import { getAdminAnalytics } from "@/lib/analytics/functions";
import { kes } from "@/lib/utils";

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
      setError(reason instanceof Error ? reason.message : "Operational analytics could not be loaded.");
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
    void loadRange(parsed.data);
  }

  function applyPreset(days: 7 | 30 | 90) {
    const endDate = getNairobiToday();
    const nextRange = {
      startDate: shiftCalendarDate(endDate, 1 - days),
      endDate,
    };
    setRange(nextRange);
    void loadRange(nextRange);
  }

  const today = getNairobiToday();
  const earliestDate = shiftCalendarDate(today, 1 - MAX_ANALYTICS_RANGE_DAYS);
  const hasActivity = Boolean(
    analytics &&
      (analytics.ordersInRange > 0 ||
        analytics.paidOrders > 0 ||
        analytics.quoteRequests.total > 0),
  );
  const authError =
    error.includes("authorized admin") ||
    error.includes("not allowed") ||
    error.includes("Unauthorized") ||
    error.includes("Auth is disabled");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <Eyebrow>Touch Line Ltd · operations</Eyebrow>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Operational analytics</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            A read-only summary of paid orders, payment follow-up, fulfilment and quote requests.
            No page views or visitor profiles are collected for this report.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void loadRange(range)} disabled={loading}>
          Refresh
        </Button>
      </div>

      <section aria-label="Analytics date range" className="mt-7 border border-line bg-cream p-4 sm:p-5">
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
                className="min-h-11 border border-line bg-paper px-3 text-ink focus:border-brass focus:outline-2 focus:outline-brass"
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
                className="min-h-11 border border-line bg-paper px-3 text-ink focus:border-brass focus:outline-2 focus:outline-brass"
              />
            </label>
          </div>
          <Button type="submit" disabled={loading}>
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
              onClick={() => applyPreset(days)}
              className="min-h-10 rounded-full border border-line px-3 text-sm text-ink-soft transition-colors hover:border-brass hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:opacity-60"
            >
              Last {days} days
            </button>
          ))}
          <span className="text-xs text-stone">Maximum range: {MAX_ANALYTICS_RANGE_DAYS} days</span>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Dates use {analytics?.range.timeZone ?? "Africa/Nairobi"} time. Payments are grouped by
          payment date; order and quote statuses show their current state for records created in
          this range.
        </p>
      </section>

      {analytics ? (
        <p className="mt-5 text-sm text-ink-soft">
          Reporting {formatRangeDate(analytics.range.startDate)} –{" "}
          {formatRangeDate(analytics.range.endDate)} ({analytics.range.timeZone})
        </p>
      ) : null}
      {loading ? (
        <p className="mt-5 text-sm text-stone" role="status">
          Loading operational totals…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-5 border border-brass bg-cream p-4 text-sm">
          {error}
          {authError ? (
            <>
              {" "}
              Confirm sign-in and the server-side ADMIN_EMAILS allowlist.
              {error.includes("authorized admin") || error.includes("Unauthorized") ? (
                <Link to="/login" className="ml-1 underline">
                  Sign in
                </Link>
              ) : null}
            </>
          ) : null}
        </p>
      ) : null}

      {!loading && !error && analytics ? (
        <>
          {!hasActivity ? (
            <p className="mt-5 border border-line bg-cream p-4 text-sm text-ink-soft">
              No order or quote activity was recorded in this date range. The totals below are zero.
            </p>
          ) : null}

          <section aria-label="Paid order totals" className="mt-5 grid gap-3 sm:grid-cols-2">
            <MetricCard label="Paid revenue" value={kes(analytics.paidRevenueKes)} detail="KES received" />
            <MetricCard label="Paid orders" value={analytics.paidOrders} detail="Paid during this range" />
          </section>

          <section aria-labelledby="payment-status-heading" className="mt-8">
            <SectionHeading
              id="payment-status-heading"
              title="Payment follow-up"
              detail={`${analytics.ordersInRange} orders created during the selected range`}
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <MetricCard label="Failed" value={analytics.payments.failed} detail="Current order status" />
              <MetricCard label="Pending" value={analytics.payments.pending} detail="Current order status" />
              <MetricCard
                label="Initializing"
                value={analytics.payments.initializing}
                detail="Current order status"
              />
            </div>
          </section>

          <section aria-labelledby="fulfillment-heading" className="mt-8">
            <SectionHeading
              id="fulfillment-heading"
              title="Fulfilment & dispatch"
              detail="Current fulfilment state for orders created in this range"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(Object.keys(fulfillmentLabels) as (keyof Analytics["fulfillment"])[]).map((status) => (
                <MetricCard
                  key={status}
                  label={fulfillmentLabels[status]}
                  value={analytics.fulfillment[status]}
                />
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <MetricCard label="Out for delivery" value={analytics.dispatch.outForDelivery} />
              <MetricCard label="Dispatch assigned" value={analytics.dispatch.assigned} />
              <MetricCard label="Awaiting assignment" value={analytics.dispatch.awaitingAssignment} />
            </div>
          </section>

          <section aria-labelledby="quote-requests-heading" className="mt-8">
            <SectionHeading
              id="quote-requests-heading"
              title="Quote requests"
              detail="Requests received during the selected range"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {(Object.keys(quoteLabels) as (keyof Analytics["quoteRequests"]["statuses"])[]).map(
                (status) => (
                  <MetricCard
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

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <div className="min-w-0 border border-line bg-cream p-4 sm:p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-2 break-words font-display text-3xl tabular-nums">{value}</p>
      {detail ? <p className="mt-1 text-xs text-stone">{detail}</p> : null}
    </div>
  );
}
