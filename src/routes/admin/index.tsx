import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  MessageSquareText,
  PackageSearch,
  Sparkles,
  Star,
  Truck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AdminErrorBanner, AdminKpiCard, AdminPageHeader } from "@/components/admin-ui";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { getAdminOrderOverview, listAdminPayments } from "@/lib/payments/admin-functions";
import { cn, kes } from "@/lib/utils";

type Overview = Awaited<ReturnType<typeof getAdminOrderOverview>>;
type RecentOrder = Awaited<ReturnType<typeof listAdminPayments>>["records"][number];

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
  const [overview, setOverview] = useState<Overview | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summary, ordersPage] = await Promise.all([
        getAdminOrderOverview(),
        listAdminPayments({ data: { offset: 0, limit: 5, filter: "all", query: "" } }),
      ]);
      setOverview(summary);
      setRecentOrders(ordersPage.records);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The order summary could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const queues = overview
    ? [
        {
          label: "Payment follow-up",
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
          detail: "Paid orders awaiting proof approval or change review",
          to: "/admin/payments" as const,
          search: { filter: "proof" as const },
          icon: Sparkles,
          accent: "border-l-brand-burgundy",
          pill: "bg-paper-deep text-ink",
        },
        {
          label: "Production & QC",
          value: overview.production_and_qc,
          detail: "Approved awards currently in workshop or quality check",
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
          label: "Quote follow-up",
          value: overview.quote_follow_up,
          detail: "New & contacted bulk/bespoke quote requests",
          to: "/admin/quotes" as const,
          search: undefined,
          icon: MessageSquareText,
          accent: "border-l-brass-deep",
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

  return (
    <div className="grid gap-6">
      <AdminPageHeader
        eyebrow="Touch Line Ltd · awards & engraving desk"
        title="Command Hub"
        subtitle="Ceremonial awards pipeline: verify Paystack receipts, lock engraving proofs, run workshop QC, and dispatch for event dates."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <>
            <Link
              to="/admin/content"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brass"
            >
              <FileText className="size-3.5 text-brass-deep" />
              Storefront Content
            </Link>
            <Link
              to="/admin/catalog"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brass"
            >
              <PackageSearch className="size-3.5 text-brass-deep" />
              Award Catalog
            </Link>
            <Link
              to="/admin/payments"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-semibold text-cream transition-colors hover:bg-ink-soft"
            >
              <ClipboardList className="size-3.5 text-brass" />
              Orders &amp; Engraving
            </Link>
          </>
        }
      />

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
          {/* Live Operations Pulse Strip */}
          <div className="flex flex-col justify-between gap-2 rounded-2xl border border-brass/30 bg-ink px-4 py-3 text-cream shadow-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brass opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-brass" />
              </span>
              <p className="text-xs font-semibold sm:text-sm">
                {activeAttentionTotal} active workflow{activeAttentionTotal === 1 ? "" : "s"} across
                desk queues
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-cream/80">
              <span>{overview.proof_decisions} proofs</span>
              <span>·</span>
              <span>{overview.production_and_qc} in workshop</span>
              <span>·</span>
              <span>{overview.quote_follow_up} quotes</span>
            </div>
          </div>

          {/* 4-Card KPI Strip */}
          <section aria-label="Order totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <AdminKpiCard
              label="All orders"
              value={overview.total_orders}
              hint="Recorded in order database"
              icon={<ClipboardList className="size-4" />}
            />
            <AdminKpiCard
              label="Payments received"
              value={kes(overview.paid_kes)}
              hint="Verified Paystack receipts"
              icon={<CreditCard className="size-4" />}
            />
            <AdminKpiCard
              label="Proof & payment queue"
              value={overview.payment_follow_up + overview.proof_decisions}
              hint={`${overview.payment_follow_up} unpaid · ${overview.proof_decisions} proof`}
              icon={<Sparkles className="size-4" />}
            />
            <AdminKpiCard
              label="Workshop, transit & quotes"
              value={
                overview.production_and_qc + overview.out_for_delivery + overview.quote_follow_up
              }
              hint={`${overview.out_for_delivery} out · ${overview.quote_follow_up} quotes`}
              icon={<Truck className="size-4" />}
            />
          </section>

          {/* Triage Queue */}
          <section aria-labelledby="admin-queues-heading">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="admin-queues-heading" className="font-display text-2xl">
                  Needs approval &amp; action
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Payment confirmation stays strictly separate from proof approval and workshop
                  production.
                </p>
              </div>
              <Link
                to="/admin/payments"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold hover:border-brass"
              >
                View all orders <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {queues.map((queue) => {
                const Icon = queue.icon;
                return (
                  <Link
                    key={queue.label}
                    to={queue.to}
                    search={queue.search}
                    className={cn(
                      "group flex min-h-24 items-center justify-between gap-4 rounded-2xl border border-line border-l-4 bg-cream p-4 shadow-(--shadow-border) transition-colors hover:border-brass sm:p-5",
                      queue.accent,
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper text-ink">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink group-hover:text-brass-deep">
                          {queue.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                          {queue.detail}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1 font-display text-2xl font-semibold tabular-nums",
                        queue.pill,
                      )}
                    >
                      {queue.value}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Recent Awards & Engraving Feed */}
          <section aria-labelledby="recent-engraving-heading">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="recent-engraving-heading" className="font-display text-2xl">
                  Recent award orders &amp; event deadlines
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Check event dates, recipient lists, and proof status before starting workshop
                  engraving.
                </p>
              </div>
              <Link
                to="/admin/payments"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold hover:border-brass"
              >
                Open full desk <ArrowRight className="size-3.5" />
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
                          <span className="rounded-full border border-brass/50 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-brass-deep">
                            {order.fulfillment_status.replaceAll("_", " ")}
                          </span>
                          {order.contact.eventDate ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink">
                              <CalendarClock
                                className="size-3 text-brass-deep"
                                aria-hidden="true"
                              />
                              Event {order.contact.eventDate}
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
                        {order.proof_note ? (
                          <p className="mt-1 text-xs font-medium text-brass-deep">
                            Proof note: {order.proof_note}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-semibold tabular-nums text-sm">
                          {kes(order.total_kes)}
                        </span>
                        <Link
                          to="/admin/payments"
                          search={{ q: order.id }}
                          className="inline-flex min-h-9 items-center rounded-xl border border-line bg-paper px-3 text-xs font-medium hover:border-brass"
                        >
                          Inspect
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Quick Workspace Shortcuts */}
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
                  detail: "Prices, lead times & live state",
                  icon: PackageSearch,
                },
                {
                  to: "/admin/reviews" as const,
                  title: "Reviews queue",
                  detail: "Moderate customer photos & notes",
                  icon: Star,
                },
                {
                  to: "/admin/analytics" as const,
                  title: "Analytics",
                  detail: "Bounded revenue & fulfilment",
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
