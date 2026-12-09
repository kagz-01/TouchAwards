import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  ExternalLink,
  Landmark,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminErrorBanner, AdminPageHeader, AdminSegmentedFilter } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { getBrandingMethod } from "@/lib/branding";
import { waLink } from "@/lib/brand";
import { ADDONS, SIZES, getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import {
  getAdminPaystackSummary,
  listAdminPayments,
  resendAdminPaymentNotice,
  reverseAdminOrder,
  setAdminOrderStatus,
  verifyAdminOrderPayment,
} from "@/lib/payments/admin-functions";
import { queueFilters, type QueueFilter } from "@/lib/payments/admin-view";
import type { OrderStatus } from "@/lib/store";
import { cn, kes } from "@/lib/utils";

type AdminStatus = Exclude<OrderStatus, "received">;
type AdminPayment = Awaited<ReturnType<typeof listAdminPayments>>["records"][number];
type PaystackSummary = Awaited<ReturnType<typeof getAdminPaystackSummary>>;
const PAGE_SIZE = 100;

const primaryNextAction: Partial<
  Record<AdminPayment["fulfillment_status"], { status: AdminStatus; label: string }>
> = {
  proof: { status: "approved", label: "Approve proof" },
  change: { status: "approved", label: "Approve proof" },
  approved: { status: "production", label: "Start production" },
  production: { status: "check", label: "Move to QC" },
  check: { status: "out", label: "Dispatch order" },
  out: { status: "delivered", label: "Confirm delivered" },
};

const nextStatuses: Partial<Record<AdminPayment["fulfillment_status"], AdminStatus[]>> = {
  proof: ["change", "approved"],
  change: ["proof", "approved"],
  approved: ["production"],
  production: ["check"],
  check: ["out"],
  out: ["delivered"],
};

const statusLabels: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  initializing: "Starting payment",
  pending: "Payment pending",
  failed: "Payment failed",
  success: "Paid",
  proof: "Proof review",
  change: "Change requested",
  approved: "Approved",
  production: "In production",
  check: "Quality check",
  out: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const validFilterIds = new Set<string>(queueFilters.map((option) => option.id));

export const Route = createFileRoute("/admin/payments")({
  validateSearch: (search: Record<string, unknown>): { filter?: QueueFilter; q?: string } => {
    const out: { filter?: QueueFilter; q?: string } = {};
    if (typeof search.filter === "string" && validFilterIds.has(search.filter)) {
      out.filter = search.filter as QueueFilter;
    }
    if (typeof search.q === "string" && search.q.trim()) {
      out.q = search.q;
    }
    return out;
  },
  component: AdminPaymentsPage,
  head: () => ({
    meta: [
      { title: "Payment & orders admin · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminPaymentsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/payments" });
  const { products } = useCatalog();
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [paystackSummary, setPaystackSummary] = useState<PaystackSummary | null>(null);
  const [settlementsOpen, setSettlementsOpen] = useState(false);
  const [confirmReverseId, setConfirmReverseId] = useState<{
    id: string;
    mode: "cancelled" | "refunded";
  } | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState(search.q ?? "");
  const [filter, setFilter] = useState<QueueFilter>(search.filter ?? "all");
  const requestId = useRef(0);

  useEffect(() => {
    setFilter(search.filter ?? "all");
    if (search.q !== undefined) setQuery(search.q);
  }, [search.filter, search.q]);

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      const currentRequestId = ++requestId.current;
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setLoadingMore(false);
      }
      setError("");
      try {
        const [result, summary] = await Promise.all([
          listAdminPayments({
            data: { offset, limit: PAGE_SIZE, filter, query },
          }),
          append ? Promise.resolve(null) : getAdminPaystackSummary().catch(() => null),
        ]);
        if (currentRequestId !== requestId.current) return;
        setPayments((current) => (append ? [...current, ...result.records] : result.records));
        if (summary) setPaystackSummary(summary);
        setTotalCount(result.totalCount);
        setHasMore(result.hasMore);
      } catch (reason) {
        if (currentRequestId !== requestId.current) return;
        setError(
          reason instanceof Error ? reason.message : "Admin payment records could not be loaded.",
        );
      } finally {
        if (currentRequestId === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [filter, query],
  );
  const refresh = useCallback(() => loadPage(0, false), [loadPage]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 250);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  async function changeStatus(orderId: string, status: AdminStatus) {
    setBusyOrder(orderId);
    try {
      await setAdminOrderStatus({ data: { orderId, status } });
      toast.success("Order status updated.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The order status was not updated.");
    } finally {
      setBusyOrder("");
    }
  }

  async function retryNotice(orderId: string) {
    setBusyOrder(orderId);
    try {
      await resendAdminPaymentNotice({ data: { orderId } });
      toast.success("Notification retry completed. Check the delivery record below.");
      await refresh();
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "The notification could not be retried.",
      );
    } finally {
      setBusyOrder("");
    }
  }

  async function verifyPayment(orderId: string) {
    setBusyOrder(orderId);
    try {
      const result = await verifyAdminOrderPayment({ data: { orderId } });
      if (result.paymentStatus === "success") {
        toast.success(
          `Paystack confirmed ${kes(result.amountPaidKes)}${result.channel ? ` via ${result.channel}` : ""}. Order moved to Proof review.`,
        );
      } else {
        toast.info(
          `Paystack status is ${result.providerStatus ?? result.paymentStatus}. Payment has not cleared yet.`,
        );
      }
      await refresh();
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Paystack verification could not be completed.",
      );
    } finally {
      setBusyOrder("");
    }
  }

  async function handleReverse(orderId: string, mode: "cancelled" | "refunded") {
    setBusyOrder(orderId);
    try {
      await reverseAdminOrder({ data: { orderId, status: mode, reason: "" } });
      toast.success(mode === "refunded" ? "Order marked refunded." : "Order cancelled.");
      setConfirmReverseId(null);
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not reverse order.");
    } finally {
      setBusyOrder("");
    }
  }

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Touch Line Ltd · order desk"
        title="Orders & fulfilment"
        subtitle="Paystack-locked order pipeline: verify receipts, view merchant balance & settlements, approve proofs, and handle reversals."
        onRefresh={() => void refresh()}
        refreshing={loading}
      />

      {paystackSummary ? (
        <section className="rounded-2xl border border-brass/30 bg-ink p-4 text-cream shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-brass">
                <Landmark className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-brass">
                  <span>Paystack Ledger</span>
                  {paystackSummary.configured ? (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                      {paystackSummary.isLiveKey ? "LIVE" : "TEST"}
                    </span>
                  ) : null}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-4 text-sm">
                  <span>
                    Balance:{" "}
                    <strong className="font-semibold text-brass tabular-nums">
                      {paystackSummary.balances.length
                        ? paystackSummary.balances
                            .map((b) => `${b.currency} ${b.balanceKes.toLocaleString()}`)
                            .join(" · ")
                        : paystackSummary.configured
                          ? "KES 0"
                          : "Unconfigured"}
                    </strong>
                  </span>
                  <span className="text-cream/80">
                    Confirmed:{" "}
                    <strong className="tabular-nums">
                      {paystackSummary.reconciliation.confirmedCount}
                    </strong>{" "}
                    ({kes(paystackSummary.reconciliation.confirmedKes)})
                  </span>
                  <span className="text-amber-300">
                    Awaiting pay:{" "}
                    <strong className="tabular-nums">
                      {paystackSummary.reconciliation.pendingCount}
                    </strong>{" "}
                    ({kes(paystackSummary.reconciliation.pendingKes)})
                  </span>
                </div>
              </div>
            </div>
            {paystackSummary.settlements.length > 0 ? (
              <button
                type="button"
                onClick={() => setSettlementsOpen((open) => !open)}
                className="min-h-9 rounded-xl border border-white/20 bg-white/6 px-3 font-mono text-xs text-cream hover:border-brass"
              >
                {settlementsOpen
                  ? "Hide bank settlements"
                  : `Bank settlements (${paystackSummary.settlements.length})`}
              </button>
            ) : null}
          </div>

          {settlementsOpen && paystackSummary.settlements.length > 0 ? (
            <div className="mt-3 grid gap-2 border-t border-white/12 pt-3 sm:grid-cols-3">
              {paystackSummary.settlements.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-mono text-[11px] text-brass">#{s.id}</p>
                    <p className="text-cream/75">
                      {s.settlementDate
                        ? new Date(s.settlementDate).toLocaleDateString("en-KE")
                        : "Scheduled"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{kes(s.totalKes)}</p>
                    <p className="font-mono text-[10px] uppercase text-emerald-300">{s.status}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <AdminErrorBanner error={error} />

      {!error ? (
        <section aria-label="Search and filter orders" className="grid gap-3">
          <div className="relative">
            <label htmlFor="admin-order-search" className="sr-only">
              Search orders by name, phone, email, award, reference, or order ID
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" />
            <input
              id="admin-order-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, phone, email, award, reference, or order ID"
              className="min-h-11 w-full rounded-xl border border-line bg-cream pr-4 pl-10 text-sm text-ink placeholder:text-stone focus:border-brass focus:outline-none"
            />
          </div>
          <AdminSegmentedFilter
            label="Filter orders by status"
            options={queueFilters}
            value={filter}
            onChange={(nextFilter) => {
              setFilter(nextFilter);
              void navigate({
                search: {
                  ...(nextFilter !== "all" ? { filter: nextFilter } : {}),
                  ...(query.trim() ? { q: query.trim() } : {}),
                },
                replace: true,
              });
            }}
          />
          <p className="text-xs text-ink-soft" aria-live="polite">
            Showing {payments.length} of {totalCount} matching orders.
          </p>
        </section>
      ) : null}

      {loading ? <p className="text-sm text-stone">Loading payment records…</p> : null}

      {!loading && !error && totalCount === 0 ? (
        <p className="rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
          {filter === "all" && !query.trim()
            ? "No payment records yet."
            : "No orders match this search and status. Try another filter or search term."}
        </p>
      ) : null}

      <ul className="grid gap-3.5">
        {payments.map((payment) => {
          const transitions =
            payment.payment_status === "success" &&
            payment.fulfillment_status !== "awaiting_payment"
              ? (nextStatuses[payment.fulfillment_status] ?? [])
              : [];
          const primaryAction =
            payment.payment_status === "success" &&
            payment.fulfillment_status !== "awaiting_payment"
              ? primaryNextAction[payment.fulfillment_status]
              : undefined;
          const secondaryTransitions = transitions.filter(
            (status) => status !== primaryAction?.status,
          );
          const notifications = payment.notifications;
          const events = payment.events;
          const itemCount = payment.lines.reduce((sum, line) => sum + line.qty, 0);

          return (
            <li
              key={payment.id}
              className="rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
            >
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-xl">{payment.contact.name}</p>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                        payment.payment_status === "success"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : payment.payment_status === "failed"
                            ? "border-red-300 bg-red-50 text-red-800"
                            : "border-amber-300 bg-amber-50 text-amber-800",
                      )}
                    >
                      {statusLabels[payment.payment_status]}
                    </span>
                    <span className="rounded-full border border-brass/60 bg-paper px-2.5 py-0.5 text-xs font-medium text-brass-deep">
                      {statusLabels[payment.fulfillment_status] ?? payment.fulfillment_status}
                    </span>
                    {payment.contact.eventDate ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-medium text-ink">
                        <CalendarClock className="size-3 text-brass-deep" aria-hidden="true" />
                        Event {payment.contact.eventDate}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 break-all text-xs text-stone">
                    Order {payment.id} · {new Date(payment.created_at).toLocaleString("en-KE")} ·{" "}
                    {payment.contact.place === "pickup"
                      ? "Park Towers collection"
                      : payment.contact.place === "upcountry"
                        ? `Upcountry${payment.contact.town ? ` (${payment.contact.town})` : ""}`
                        : "Nairobi delivery"}
                  </p>
                  <p className="mt-2 text-sm text-ink-soft">
                    {itemCount} {itemCount === 1 ? "award" : "awards"} ·{" "}
                    {payment.lines
                      .map((line) => getProduct(line.slug, products)?.name ?? line.slug)
                      .join(", ")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-ink-soft">
                    {payment.lines.map((line) => {
                      const product = getProduct(line.slug, products);
                      const method = product
                        ? getBrandingMethod(product, line.engraving.brandingMethod)
                        : undefined;
                      const previewWording =
                        line.names.length > 0
                          ? `${line.names.length} recipient ${line.names.length === 1 ? "name" : "names"}`
                          : line.engraving.lines.filter(Boolean).join(" / ") || "Wording pending";
                      return (
                        <span
                          key={line.id}
                          className="rounded-lg border border-line/70 bg-paper px-2.5 py-1"
                        >
                          {previewWording}
                          {method ? ` · ${method.label}` : ""}
                          {line.addons.length > 0
                            ? ` · +${line.addons
                                .map((id) => ADDONS.find((a) => a.id === id)?.label ?? id)
                                .join(", ")}`
                            : ""}
                        </span>
                      );
                    })}
                  </div>
                  {payment.proof_note ? (
                    <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-950">
                      Customer proof note: “{payment.proof_note}”
                    </p>
                  ) : null}
                  {payment.delivery_slot_name ? (
                    <p className="mt-1.5 text-xs text-ink-soft">
                      Window: {payment.delivery_slot_name} · {kes(payment.delivery_fee_kes)}
                    </p>
                  ) : null}
                  {payment.payment_status !== "success" ? (
                    <p className="mt-1.5 break-all text-xs text-stone">
                      Paystack ref: {payment.payment_reference}
                      {payment.provider_status ? ` · ${payment.provider_status}` : ""}
                    </p>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-line/70 bg-paper p-3 text-sm">
                  <div>
                    <p className="text-[11px] text-stone uppercase">Order total</p>
                    <p className="mt-0.5 font-semibold tabular-nums">{kes(payment.total_kes)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone uppercase">Paid so far</p>
                    <p className="mt-0.5 font-semibold tabular-nums">
                      {kes(payment.amount_paid_kes)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {payment.payment_status !== "success" ? (
                    <Button
                      type="button"
                      variant="brass"
                      className="rounded-xl px-3.5 text-xs sm:text-sm"
                      disabled={busyOrder === payment.id}
                      onClick={() => void verifyPayment(payment.id)}
                    >
                      <RefreshCw
                        className={cn("size-3.5", busyOrder === payment.id && "animate-spin")}
                        aria-hidden="true"
                      />
                      {busyOrder === payment.id ? "Checking Paystack…" : "Verify with Paystack"}
                    </Button>
                  ) : null}
                  {primaryAction ? (
                    <Button
                      type="button"
                      className="rounded-xl px-3.5 text-xs sm:text-sm"
                      disabled={busyOrder === payment.id}
                      onClick={() => void changeStatus(payment.id, primaryAction.status)}
                    >
                      {busyOrder === payment.id ? "Updating…" : primaryAction.label}
                      <ArrowRight className="size-3.5" />
                    </Button>
                  ) : null}
                  {secondaryTransitions.map((status) => (
                    <Button
                      key={status}
                      type="button"
                      variant="ghost"
                      className="rounded-xl px-3 text-xs"
                      disabled={busyOrder === payment.id}
                      onClick={() => void changeStatus(payment.id, status)}
                    >
                      {statusLabels[status]}
                    </Button>
                  ))}
                  {notifications.some((notice) => notice.status !== "sent") ? (
                    <Button
                      variant="ghost"
                      className="rounded-xl px-3 text-xs"
                      disabled={busyOrder === payment.id}
                      onClick={() => void retryNotice(payment.id)}
                    >
                      Retry email
                    </Button>
                  ) : null}
                  {payment.fulfillment_status !== "cancelled" &&
                  payment.fulfillment_status !== "refunded" ? (
                    confirmReverseId?.id === payment.id ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-2.5 py-1 text-xs text-red-900">
                        <span>
                          Confirm {confirmReverseId.mode === "refunded" ? "refund" : "cancel"}?
                        </span>
                        <button
                          type="button"
                          disabled={busyOrder === payment.id}
                          onClick={() => void handleReverse(payment.id, confirmReverseId.mode)}
                          className="rounded bg-red-700 px-2 py-0.5 font-semibold text-white hover:bg-red-800"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReverseId(null)}
                          className="px-1 text-stone hover:text-ink"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <>
                        {payment.payment_status === "success" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            className="rounded-xl px-2.5 text-xs text-amber-800 hover:bg-amber-50"
                            disabled={busyOrder === payment.id}
                            onClick={() =>
                              setConfirmReverseId({ id: payment.id, mode: "refunded" })
                            }
                          >
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                            Mark refunded
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            className="rounded-xl px-2.5 text-xs text-red-700 hover:bg-red-50"
                            disabled={busyOrder === payment.id}
                            onClick={() =>
                              setConfirmReverseId({ id: payment.id, mode: "cancelled" })
                            }
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            Cancel
                          </Button>
                        )}
                      </>
                    )
                  ) : null}
                </div>
              </div>

              <details className="mt-4 border-t border-line pt-3">
                <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-brass">
                  View customer, engraving, payment and history
                </summary>
                <div className="mt-3 grid gap-5 border-t border-line pt-4 lg:grid-cols-2">
                  <section aria-label="Customer and delivery details">
                    <h2 className="text-sm font-medium">Customer & delivery</h2>
                    <div className="mt-2 grid gap-1 text-sm text-ink-soft">
                      <a className="w-fit underline" href={`tel:${payment.contact.phone}`}>
                        {payment.contact.phone}
                      </a>
                      <a
                        className="w-fit break-all underline"
                        href={`mailto:${payment.contact.email}`}
                      >
                        {payment.contact.email}
                      </a>
                      {payment.contact.company ? <p>{payment.contact.company}</p> : null}
                      <p>
                        {payment.contact.place}
                        {payment.contact.town ? ` · ${payment.contact.town}` : ""}
                      </p>
                      <p>Event date: {payment.contact.eventDate || "Not set"}</p>
                      {payment.contact.note ? (
                        <p className="mt-2 whitespace-pre-wrap">
                          Customer note: {payment.contact.note}
                        </p>
                      ) : null}
                    </div>
                  </section>

                  <section aria-label="Payment details">
                    <h2 className="text-sm font-medium">Payment details</h2>
                    <dl className="mt-2 grid gap-1 text-sm text-ink-soft">
                      <div className="flex justify-between gap-3">
                        <dt>Order total</dt>
                        <dd>{kes(payment.total_kes)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Delivery fee</dt>
                        <dd>{kes(payment.delivery_fee_kes)}</dd>
                      </div>
                      {payment.delivery_slot_name ? (
                        <div className="flex justify-between gap-3">
                          <dt>Delivery window</dt>
                          <dd>{payment.delivery_slot_name}</dd>
                        </div>
                      ) : null}
                      <div className="flex justify-between gap-3">
                        <dt>Due now</dt>
                        <dd>{kes(payment.amount_due_kes)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Paid so far</dt>
                        <dd>{kes(payment.amount_paid_kes)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Payment reference</dt>
                        <dd className="break-all text-right">{payment.payment_reference}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Paystack</dt>
                        <dd>
                          {payment.channel ?? payment.provider_status ?? "Awaiting confirmation"}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section aria-label="Award and engraving details">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-medium">Awards &amp; engraving spec</h2>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to="/proof/$orderId"
                          params={{ orderId: payment.id }}
                          search={{ reference: payment.payment_reference }}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:border-brass"
                        >
                          Customer proof <ExternalLink className="size-3" />
                        </Link>
                        {payment.contact.phone ? (
                          <a
                            href={waLink(
                              `Hello ${payment.contact.name}, regarding your TouchAwards order ${payment.id} proof.`,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:border-brass"
                          >
                            <MessageCircle className="size-3" />
                            Desk WhatsApp
                          </a>
                        ) : null}
                      </div>
                    </div>
                    <ul className="mt-2 grid gap-2 text-sm text-ink-soft">
                      {payment.lines.map((line) => {
                        const product = getProduct(line.slug, products);
                        const size = SIZES.find((item) => item.id === line.sizeId);
                        const method = product
                          ? getBrandingMethod(product, line.engraving.brandingMethod)
                          : undefined;
                        return (
                          <li
                            key={line.id}
                            className="rounded-xl border border-line/60 bg-paper p-3"
                          >
                            <p className="font-medium text-ink">
                              {line.qty} × {product?.name ?? line.slug}
                              {size ? ` (${size.label})` : ""}
                            </p>
                            <p className="mt-0.5 text-xs text-stone">
                              Lettering: {line.engraving.font}
                              {method ? ` · Marking: ${method.label}` : ""}
                              {line.addons.length > 0
                                ? ` · Extras: ${line.addons
                                    .map((id) => ADDONS.find((a) => a.id === id)?.label ?? id)
                                    .join(", ")}`
                                : ""}
                            </p>
                            {line.names.length ? (
                              <p className="mt-1 text-xs">Recipients: {line.names.join(", ")}</p>
                            ) : null}
                            {line.engraving.lines.filter(Boolean).length ? (
                              <p className="mt-1 text-xs">
                                Engraving: {line.engraving.lines.filter(Boolean).join(" / ")}
                              </p>
                            ) : null}
                            {line.engraving.customPreviewUrl ? (
                              <div className="mt-2 flex items-center gap-3 rounded-lg border border-brass/35 bg-cream p-2">
                                <img
                                  src={line.engraving.customPreviewUrl}
                                  alt={`Studio proof for ${product?.name ?? line.slug}`}
                                  className="size-14 shrink-0 rounded bg-white object-contain p-0.5"
                                />
                                <div className="min-w-0 text-xs">
                                  <p className="font-mono font-semibold text-brass-deep uppercase">
                                    Live Studio ·{" "}
                                    {line.engraving.customizationPayload?.customization_type ??
                                      "Custom"}
                                  </p>
                                  {line.engraving.customSummary ? (
                                    <p className="truncate text-ink">
                                      {line.engraving.customSummary}
                                    </p>
                                  ) : null}
                                  <a
                                    href={line.engraving.customPreviewUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-ink underline underline-offset-2"
                                  >
                                    Open full PNG proof →
                                  </a>
                                </div>
                              </div>
                            ) : null}
                            {line.engraving.logo ? (
                              <p className="mt-1 text-xs text-brass-deep">
                                Preview logo included — confirm high-res/vector artwork before
                                cutting.
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                    {payment.proof_note ? (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-ink-soft">
                        Proof note: {payment.proof_note}
                      </p>
                    ) : null}
                  </section>

                  <section aria-label="Notification and order history">
                    <h2 className="text-sm font-medium">Notifications & history</h2>
                    {notifications.length ? (
                      <ul className="mt-2 grid gap-1 text-xs text-stone">
                        {notifications.map((notice) => (
                          <li key={notice.recipient}>
                            Email to {notice.recipient}: {notice.status} · {notice.attempts ?? 0}{" "}
                            attempt(s)
                            {notice.lastError ? ` · ${notice.lastError}` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-stone">No notification records.</p>
                    )}
                    {events.length ? (
                      <ol className="mt-3 grid gap-1 text-xs text-stone">
                        {events.map((event, index) => (
                          <li key={`${event.eventType}-${event.createdAt}-${index}`}>
                            {event.createdAt
                              ? new Date(event.createdAt).toLocaleString("en-KE")
                              : ""}
                            {" · "}
                            {event.actor} · {event.eventType}
                            {event.details ? ` · ${JSON.stringify(event.details)}` : ""}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-2 text-sm text-stone">No order history recorded.</p>
                    )}
                  </section>
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      {hasMore && !error ? (
        <div className="mt-5 flex justify-center">
          <Button
            variant="ghost"
            disabled={loading || loadingMore}
            onClick={() => void loadPage(payments.length, true)}
          >
            {loadingMore ? "Loading orders…" : "Load more orders"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
