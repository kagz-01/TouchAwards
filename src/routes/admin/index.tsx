import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  MapPin,
  MessageSquareText,
  Monitor,
  PackageSearch,
  Plus,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Truck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { OrdersTrendChart, ProductionFunnel } from "@/components/admin-charts";
import { AdminErrorBanner, AdminKpiCard, AdminPageHeader } from "@/components/admin-ui";
import { getAdminAnalytics } from "@/lib/analytics/functions";
import { getNairobiToday, shiftCalendarDate } from "@/lib/analytics/input";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { getAdminOrderOverview, listAdminPayments } from "@/lib/payments/admin-functions";
import { cn, kes } from "@/lib/utils";

type Overview = Awaited<ReturnType<typeof getAdminOrderOverview>>;
type Analytics = Awaited<ReturnType<typeof getAdminAnalytics>>;
type RecentOrder = Awaited<ReturnType<typeof listAdminPayments>>["records"][number];
type RangeDays = 7 | 30 | 90;

export const Route = createFileRoute("/admin/")({
  component: AdminHomePage,
  head: () => ({
    meta: [
      { title: "Command Hub · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminHomePage() {
  const { products } = useCatalog();
  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(
    async (days: RangeDays = rangeDays) => {
      setLoading(true);
      setError("");
      const endDate = getNairobiToday();
      const startDate = shiftCalendarDate(endDate, 1 - days);
      try {
        const [summary, ordersPage, telemetry] = await Promise.all([
          getAdminOrderOverview(),
          listAdminPayments({ data: { offset: 0, limit: 5, filter: "all", query: "" } }),
          getAdminAnalytics({ data: { startDate, endDate } }),
        ]);
        setOverview(summary);
        setRecentOrders(ordersPage.records);
        setAnalytics(telemetry);
      } catch (reason) {
        setError(
          reason instanceof Error ? reason.message : "The Command Hub summary could not be loaded.",
        );
      } finally {
        setLoading(false);
      }
    },
    [rangeDays],
  );

  useEffect(() => {
    void refresh(rangeDays);
  }, [rangeDays, refresh]);

  function handleExportCsv() {
    if (!overview || !analytics) return;
    const rows: string[][] = [
      ["Section", "Metric", "Value", "Detail"],
      [
        "Range",
        "Window",
        `${analytics.range.startDate} to ${analytics.range.endDate}`,
        analytics.range.timeZone,
      ],
      ["Overview", "All-time orders", String(overview.total_orders), ""],
      ["Overview", "All-time paid KES", String(overview.paid_kes), "KES"],
      ["Range Summary", `Orders (${rangeDays}d)`, String(analytics.ordersInRange), ""],
      ["Range Summary", `Paid orders (${rangeDays}d)`, String(analytics.paidOrders), ""],
      ["Range Summary", `Paid revenue (${rangeDays}d)`, String(analytics.paidRevenueKes), "KES"],
      ["Queues", "Payment follow-up", String(overview.payment_follow_up), ""],
      ["Queues", "Proof decisions", String(overview.proof_decisions), ""],
      ["Queues", "Production & QC", String(overview.production_and_qc), ""],
      ["Queues", "Out for delivery", String(overview.out_for_delivery), ""],
      ["Queues", "Pending quotes", String(overview.quote_follow_up), ""],
      ...analytics.topAwards.map((item) => [
        "Top Awards",
        getProduct(item.slug, products)?.name ?? item.slug,
        `${item.units} pcs (${item.orderCount} orders)`,
        `KES ${item.revenueKes}`,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `touchawards-command-hub-${rangeDays}d-${getNairobiToday()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const queues = overview
    ? [
        {
          label: "Verify Paystack payments",
          value: overview.payment_follow_up,
          detail: "Orders awaiting confirmed Paystack payment",
          to: "/admin/payments" as const,
          search: { filter: "payment_attention" as const },
          icon: CreditCard,
          accent: "border-l-amber-600",
          pill: "bg-amber-100 text-amber-900",
        },
        {
          label: "Proof decisions",
          value: overview.proof_decisions,
          detail: "Paid orders awaiting proof review or changes",
          to: "/admin/payments" as const,
          search: { filter: "proof" as const },
          icon: Sparkles,
          accent: "border-l-brand-burgundy",
          pill: "bg-paper-deep text-ink",
        },
        {
          label: "Production & QC",
          value: overview.production_and_qc,
          detail: "Approved awards currently in workshop or QC",
          to: "/admin/payments" as const,
          search: { filter: "production" as const },
          icon: CheckCircle2,
          accent: "border-l-brass",
          pill: "bg-brass/20 text-brass-deep",
        },
        {
          label: "Out for delivery",
          value: overview.out_for_delivery,
          detail: "Dispatched awards awaiting delivery confirmation",
          to: "/admin/delivery" as const,
          search: undefined,
          icon: Truck,
          accent: "border-l-emerald-600",
          pill: "bg-emerald-100 text-emerald-900",
        },
        {
          label: "Quotes & bespoke requests",
          value: overview.quote_follow_up,
          detail: "Bulk & bespoke enquiries needing follow-up",
          to: "/admin/quotes" as const,
          search: undefined,
          icon: MessageSquareText,
          accent: "border-l-brass-deep",
          pill: "bg-paper-deep text-ink",
        },
        {
          label: "Reviews queue",
          value: analytics?.reviews.pending ?? 0,
          detail: `${analytics?.reviews.approved ?? 0} published customer reviews`,
          to: "/admin/reviews" as const,
          search: undefined,
          icon: Star,
          accent: "border-l-ink",
          pill: "bg-paper-deep text-ink",
        },
      ]
    : [];

  const activeAttentionTotal = overview
    ? overview.payment_follow_up +
      overview.proof_decisions +
      overview.production_and_qc +
      overview.out_for_delivery +
      overview.quote_follow_up
    : 0;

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
        eyebrow="Touch Line Ltd · awards & engraving desk"
        title="Command Hub"
        subtitle="Verify Paystack receipts, lock engraving proofs, track workshop production, and publish new awards to the live database."
        actions={
          <>
            <Link
              to="/admin/content"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brass"
            >
              <FileText className="size-3.5 text-brass-deep" />
              Site CMS
            </Link>
            <Link
              to="/admin/catalog"
              className="brass-sheen inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brass px-3.5 text-xs font-bold text-[#230c0f] transition-colors hover:bg-[#d8ab43]"
            >
              <Plus className="size-3.5" />
              Add Award
            </Link>
            <Link
              to="/admin/payments"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-semibold text-cream transition-colors hover:bg-ink-soft"
            >
              <ClipboardList className="size-3.5 text-brass" />
              Orders &amp; Verify
            </Link>
          </>
        }
      />

      {/* Timeframe & Utility Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Analytics timeframe"
          className="inline-flex items-center rounded-full border border-line bg-cream p-1 shadow-xs"
        >
          {([7, 30, 90] as RangeDays[]).map((days) => (
            <button
              key={days}
              type="button"
              role="tab"
              aria-selected={rangeDays === days}
              onClick={() => setRangeDays(days)}
              className={cn(
                "min-h-8 rounded-full px-3.5 font-mono text-xs font-semibold transition-colors",
                rangeDays === days ? "bg-ink text-cream" : "text-ink-soft hover:text-ink",
              )}
            >
              {days}D
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh(rangeDays)}
            disabled={loading}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-cream px-3 text-xs font-semibold text-ink hover:border-brass disabled:opacity-50"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin text-brass-deep")} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!overview || !analytics}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-cream px-3 text-xs font-semibold text-ink hover:border-brass disabled:opacity-50"
          >
            <Download className="size-3.5 text-brass-deep" />
            Export CSV
          </button>
        </div>
      </div>

      <AdminErrorBanner error={error} />

      {loading && !overview ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-line bg-cream"
            />
          ))}
        </div>
      ) : null}

      {!error && overview ? (
        <>
          {/* Live Shoppers & Operations Pulse Strip */}
          <div className="flex flex-col justify-between gap-2 rounded-2xl border border-brass/30 bg-ink px-4 py-3 text-cream shadow-sm sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="relative flex size-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
              </span>
              <p className="text-xs font-semibold sm:text-sm">
                {analytics?.telemetry.liveNow.activeSessions ?? 0} Active Shopper
                {(analytics?.telemetry.liveNow.activeSessions ?? 0) === 1 ? "" : "s"} ·{" "}
                {activeAttentionTotal} workflow{activeAttentionTotal === 1 ? "" : "s"} in queue
              </p>
              {(analytics?.telemetry.liveNow.activeVisitors ?? []).slice(0, 3).map((visitor) => (
                <span
                  key={visitor.sessionId}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[10px] text-cream/90"
                >
                  <MapPin className="size-2.5 text-brass" aria-hidden="true" />
                  {visitor.city || visitor.country || "Kenya"} · {visitor.path.slice(0, 18)}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-cream/80">
              <span>
                {analytics?.telemetry.funnel.visits ?? 0} visits ({rangeDays}d)
              </span>
              <span>·</span>
              <span>{overview.payment_follow_up} pay check</span>
              <span>·</span>
              <span>{overview.proof_decisions} proofs</span>
              <span>·</span>
              <span>{analytics?.catalog.published ?? products.length} live awards</span>
            </div>
          </div>

          {/* 4-Card KPI Strip */}
          <section aria-label="Operations totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <AdminKpiCard
              label={`Paid revenue (${rangeDays}d)`}
              value={kes(analytics?.paidRevenueKes ?? 0)}
              hint={`All-time paid: ${kes(overview.paid_kes)}`}
              icon={<CreditCard className="size-4" />}
            />
            <AdminKpiCard
              label={`Orders (${rangeDays}d)`}
              value={analytics?.ordersInRange ?? 0}
              hint={`${analytics?.paidOrders ?? 0} paid · ${overview.total_orders} all-time`}
              icon={<ClipboardList className="size-4" />}
            />
            <AdminKpiCard
              label="Pay & proof queue"
              value={overview.payment_follow_up + overview.proof_decisions}
              hint={`${overview.payment_follow_up} unverified · ${overview.proof_decisions} proofs`}
              icon={<Sparkles className="size-4" />}
            />
            <AdminKpiCard
              label={`Quotes & reviews (${rangeDays}d)`}
              value={analytics?.quoteRequests.total ?? 0}
              hint={`${overview.quote_follow_up} open quotes · ${analytics?.reviews.pending ?? 0} reviews`}
              icon={<MessageSquareText className="size-4" />}
            />
          </section>

          {/* Trend Chart + Action Queue */}
          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl">Orders, receipts &amp; quote requests</h2>
                  <p className="text-xs text-ink-soft">
                    First-party daily database totals ({rangeDays}d · Africa/Nairobi)
                  </p>
                </div>
                <Link
                  to="/admin/analytics"
                  className="text-xs font-semibold text-brass-deep hover:underline"
                >
                  Full analytics →
                </Link>
              </div>
              <OrdersTrendChart data={analytics?.dailySeries ?? []} />
            </div>

            <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl">Needs approval &amp; action</h2>
                <span className="rounded-full bg-paper-deep px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-ink uppercase">
                  Live Queue
                </span>
              </div>
              <div className="grid flex-1 gap-2">
                {queues.map((queue) => {
                  const Icon = queue.icon;
                  return (
                    <Link
                      key={queue.label}
                      to={queue.to}
                      search={queue.search}
                      className={cn(
                        "group flex items-center justify-between gap-3 rounded-xl border border-line border-l-4 bg-paper px-3 py-2.5 transition-colors hover:border-brass",
                        queue.accent,
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon className="size-4 shrink-0 text-brass-deep" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink group-hover:text-brass-deep">
                            {queue.label}
                          </p>
                          <p className="truncate text-[11px] text-stone">{queue.detail}</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                          queue.pill,
                        )}
                      >
                        {queue.value}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pipeline Funnel + Top Ordered Awards + Admin Audit Stream */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <h2 className="font-display text-xl">Shopping &amp; workshop funnel</h2>
              <p className="mt-0.5 mb-4 text-xs text-ink-soft">
                Storefront views, cart adds, Paystack receipts &amp; dispatch ({rangeDays}d)
              </p>
              <ProductionFunnel
                steps={
                  analytics && analytics.telemetry.funnel.visits > 0
                    ? [
                        { step: "Page visits", count: analytics.telemetry.funnel.visits },
                        { step: "Award views", count: analytics.telemetry.funnel.productViews },
                        { step: "Cart adds", count: analytics.telemetry.funnel.cartAdds },
                        { step: "Paid orders", count: analytics.paidOrders },
                        ...funnelSteps.slice(-1),
                      ]
                    : funnelSteps
                }
              />
            </div>

            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl">Top ordered awards</h2>
                  <p className="text-xs text-ink-soft">Ranked by units &amp; order value</p>
                </div>
                <Link
                  to="/admin/catalog"
                  className="text-xs font-semibold text-brass-deep hover:underline"
                >
                  Catalog →
                </Link>
              </div>
              {analytics?.topAwards.length ? (
                <div className="space-y-2">
                  {analytics.topAwards.map((item) => {
                    const product = getProduct(item.slug, products);
                    return (
                      <div
                        key={item.slug}
                        className="flex items-center gap-3 rounded-xl border border-line/70 bg-paper p-2.5"
                      >
                        {product?.image ? (
                          <img
                            src={product.image}
                            alt=""
                            className="size-10 shrink-0 rounded-lg bg-cream object-contain p-0.5"
                          />
                        ) : (
                          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-cream font-mono text-[10px] text-stone">
                            AWD
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-ink">
                            {product?.name ?? item.slug}
                          </p>
                          <p className="font-mono text-[11px] text-stone">
                            {item.units} pcs · {item.orderCount} orders
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-ink">
                          {kes(item.revenueKes)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-6 text-xs text-stone">
                  Top awards will rank here automatically as orders arrive.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex items-center gap-2">
                <Clock className="size-4 text-brass-deep" aria-hidden="true" />
                <h2 className="font-display text-xl">Recent catalog updates</h2>
              </div>
              {analytics?.recentEvents.length ? (
                <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1 text-xs">
                  {analytics.recentEvents.map((ev, idx) => (
                    <div
                      key={`${ev.productSlug}-${ev.createdAt}-${idx}`}
                      className="border-l-2 border-brass pl-2.5"
                    >
                      <p className="font-medium text-ink">
                        <span className="mr-1 font-mono text-[10px] uppercase text-brass-deep">
                          [{ev.eventType}]
                        </span>
                        {ev.name}
                      </p>
                      <p className="font-mono text-[11px] text-stone">
                        {ev.actorEmail} ·{" "}
                        {new Date(ev.createdAt).toLocaleString("en-KE", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-xs text-stone">
                  Catalog product creations, updates &amp; publishing actions log here.
                </p>
              )}
            </div>
          </div>

          {/* Storefront Insights: Regions, Devices, Top Viewed & Abandoned Carts */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="size-4 text-brass-deep" aria-hidden="true" />
                  <h2 className="font-display text-xl">Most viewed awards</h2>
                </div>
                <span className="font-mono text-xs text-stone">
                  {analytics?.telemetry.funnel.productViews ?? 0} views
                </span>
              </div>
              {analytics?.telemetry.topViewed.length ? (
                <div className="space-y-2">
                  {analytics.telemetry.topViewed.slice(0, 5).map((item) => {
                    const product = getProduct(item.slug, products);
                    return (
                      <div
                        key={item.slug}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line/70 bg-paper px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-ink">
                          {product?.name ?? item.slug}
                        </span>
                        <span className="shrink-0 font-mono text-stone tabular-nums">
                          {item.views} views · {item.cartAdds} cart
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-4 text-xs text-stone">
                  Most-viewed trophies populate live as visitors browse `/shop`.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 text-brass-deep" aria-hidden="true" />
                  <h2 className="font-display text-xl">Shopper regions &amp; devices</h2>
                </div>
                <span className="font-mono text-xs text-stone">
                  {analytics?.telemetry.funnel.uniqueShoppers ?? 0} shoppers
                </span>
              </div>
              <div className="mb-3 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-ink">
                  <Smartphone className="size-3 text-brass-deep" />
                  Mobile {analytics?.telemetry.devices.mobile ?? 0}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-ink">
                  <Monitor className="size-3 text-brass-deep" />
                  Desktop {analytics?.telemetry.devices.desktop ?? 0}
                </span>
              </div>
              {analytics?.telemetry.topCities.length ? (
                <div className="space-y-1.5">
                  {analytics.telemetry.topCities.slice(0, 4).map((c) => (
                    <div
                      key={`${c.city}-${c.country}`}
                      className="flex items-center justify-between rounded-xl border border-line/70 bg-paper px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-ink">
                        {c.city}
                        {c.country ? <span className="text-stone"> · {c.country}</span> : null}
                      </span>
                      <span className="font-mono font-semibold text-brass-deep">{c.sessions}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-stone">
                  City breakdowns populate automatically from edge Geo-IP headers in production.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="size-4 text-brass-deep" aria-hidden="true" />
                  <h2 className="font-display text-xl">Abandoned carts</h2>
                </div>
                <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900">
                  {analytics?.telemetry.abandonedCarts.dropOffRate ?? 0}% drop-off
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-line bg-paper p-3">
                  <p className="text-[11px] text-stone">Unfinished sessions</p>
                  <p className="mt-0.5 font-display text-2xl tabular-nums text-ink">
                    {analytics?.telemetry.abandonedCarts.abandonedSessions ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-paper p-3">
                  <p className="text-[11px] text-stone">Checkout at risk</p>
                  <p className="mt-0.5 font-display text-lg tabular-nums text-brass-deep">
                    {kes(analytics?.telemetry.abandonedCarts.estimatedValueKes ?? 0)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-soft">
                Sessions adding awards to cart/checkout without completing Paystack within 15 min.
              </p>
            </div>
          </div>

          {/* Recent Award Orders & Paystack Verification */}
          <section aria-labelledby="recent-engraving-heading">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="recent-engraving-heading" className="font-display text-2xl">
                  Recent award orders &amp; proof verification
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Inspect recipient artwork, verify Paystack receipts, or open dispatch handoff.
                </p>
              </div>
              <Link
                to="/admin/payments"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold hover:border-brass"
              >
                Open full orders desk <ArrowRight className="size-3.5" />
              </Link>
            </div>
            {recentOrders.length === 0 ? (
              <p className="rounded-2xl border border-line bg-cream p-5 text-sm text-ink-soft">
                No award orders have been recorded yet.
              </p>
            ) : (
              <ul className="grid gap-2.5">
                {recentOrders.map((order) => {
                  const pieceCount = order.lines.reduce((sum, line) => sum + line.qty, 0);
                  const recipientCount = order.lines.reduce(
                    (sum, line) => sum + line.names.length,
                    0,
                  );
                  return (
                    <li
                      key={order.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg text-ink">
                            {order.contact.name}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              order.payment_status === "success"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                : "border-amber-300 bg-amber-50 text-amber-800",
                            )}
                          >
                            {order.payment_status === "success" ? "Paid" : order.payment_status}
                          </span>
                          <span className="rounded-full border border-brass/50 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-brass-deep">
                            {order.fulfillment_status.replaceAll("_", " ")}
                          </span>
                          {order.contact.eventDate ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink">
                              <CalendarClock
                                className="size-3 text-brass-deep"
                                aria-hidden="true"
                              />
                              {order.contact.eventDate}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-xs text-ink-soft">
                          {pieceCount} {pieceCount === 1 ? "award" : "awards"} (
                          {order.lines
                            .map((line) => getProduct(line.slug, products)?.name ?? line.slug)
                            .join(", ")}
                          ){recipientCount > 0 ? ` · ${recipientCount} named recipients` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">
                          {kes(order.total_kes)}
                        </span>
                        <Link
                          to="/admin/payments"
                          search={{ q: order.id }}
                          className="inline-flex min-h-9 items-center rounded-xl border border-line bg-paper px-3 text-xs font-semibold hover:border-brass"
                        >
                          {order.payment_status === "success" ? "Inspect proof" : "Verify Paystack"}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Workspace Shortcuts */}
          <section aria-label="Workspace shortcuts">
            <h2 className="mb-3 font-display text-xl">Desk workspaces</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  to: "/admin/customers" as const,
                  title: "Customers",
                  detail: "Order-grouped directory",
                  icon: Users,
                },
                {
                  to: "/admin/catalog" as const,
                  title: "Award catalog",
                  detail: "Photos, prices & live DB",
                  icon: PackageSearch,
                },
                {
                  to: "/admin/reviews" as const,
                  title: "Reviews queue",
                  detail: "Moderate photos & notes",
                  icon: Star,
                },
                {
                  to: "/admin/analytics" as const,
                  title: "Analytics",
                  detail: "Custom range reports",
                  icon: BarChart3,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.to}
                    to={card.to}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) transition-colors hover:border-brass"
                  >
                    <span className="grid size-9 place-items-center rounded-xl border border-line bg-paper text-brass-deep">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{card.title}</p>
                      <p className="mt-0.5 text-xs text-stone">{card.detail}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
