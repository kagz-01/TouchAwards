import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  HeartHandshake,
  Landmark,
  MessageCircle,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminImageUploader } from "@/components/admin-image-uploader";
import {
  AdminConciergeSwapModal,
  AdminReconcileModal,
  AdminReversalModal,
} from "@/components/admin-order-modals";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { getBrandingMethod } from "@/lib/branding";
import { waLink } from "@/lib/brand";
import { ADDONS, SIZES, getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import {
  attachAdminPreDispatchPhoto,
  cleanupUnpaidOrders,
  getAdminPaystackSummary,
  listAdminPayments,
  removeAdminUnpaidOrder,
  resendAdminPaymentNotice,
  setAdminOrderStatus,
  verifyAdminOrderPayment,
} from "@/lib/payments/admin-functions";

function escHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function cleanWaPhone(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `254${digits.slice(1)}`;
  return digits;
}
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
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [reversalModalOrder, setReversalModalOrder] = useState<{
    order: AdminPayment;
    mode: "cancelled" | "refunded";
  } | null>(null);
  const [reconcileModalOrder, setReconcileModalOrder] = useState<AdminPayment | null>(null);
  const [conciergeModalOrder, setConciergeModalOrder] = useState<AdminPayment | null>(null);
  const [cleaningUnpaid, setCleaningUnpaid] = useState(false);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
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

  async function handleCleanupUnpaid() {
    if (
      !window.confirm(
        "Verify all unpaid orders with Paystack first (recovering any late payments) and permanently delete genuinely abandoned unpaid attempts?",
      )
    ) {
      return;
    }
    setCleaningUnpaid(true);
    try {
      const res = await cleanupUnpaidOrders();
      toast.success(
        `Checked ${res.checked} unpaid orders: ${res.recovered} recovered, ${res.deleted} abandoned removed.`,
      );
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Cleanup failed.");
    } finally {
      setCleaningUnpaid(false);
    }
  }

  async function handlePreDispatchPhoto(orderId: string, photoUrl: string) {
    if (!photoUrl) return;
    setBusyOrder(orderId);
    try {
      await attachAdminPreDispatchPhoto({ data: { orderId, photoUrl } });
      toast.success("Pre-dispatch QC photo attached — visible on customer order tracker.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not attach photo.");
    } finally {
      setBusyOrder("");
    }
  }

  async function handleDeleteUnpaid(orderId: string) {
    setBusyOrder(orderId);
    try {
      await removeAdminUnpaidOrder({ data: { orderId } });
      toast.success("Abandoned unpaid order removed.");
      setConfirmDeleteOrderId(null);
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not delete unpaid order.");
    } finally {
      setBusyOrder("");
    }
  }

  function printWorkshopSlip(payment: AdminPayment) {
    const win = window.open("", "_blank", "width=840,height=900");
    if (!win) {
      toast.error("Allow popups to print the workshop job sheet.");
      return;
    }
    const lineRows = payment.lines
      .map((line, index) => {
        const product = getProduct(line.slug, products);
        const size = SIZES.find((item) => item.id === line.sizeId);
        const method = product ? getBrandingMethod(product, line.engraving.brandingMethod) : null;
        return `<div style="border:1px solid #ddd;border-radius:10px;padding:14px;margin-bottom:12px;">
          <h3 style="margin:0 0 6px 0;font-size:16px;">#${index + 1} · ${line.qty} × ${escHtml(product?.name ?? line.slug)}${size ? ` (${escHtml(size.label)})` : ""}</h3>
          <p style="margin:0 0 6px 0;font-size:13px;color:#555;">Lettering: ${escHtml(line.engraving.font)}${method ? ` · Branding: ${escHtml(method.label)}` : ""}${line.addons.length ? ` · Extras: ${escHtml(line.addons.join(", "))}` : ""}</p>
          ${line.engraving.lines.filter(Boolean).length ? `<p style="margin:0 0 4px 0;font-size:14px;"><strong>Engraving Wording:</strong> ${escHtml(line.engraving.lines.filter(Boolean).join(" / "))}</p>` : ""}
          ${line.names.length ? `<p style="margin:0 0 4px 0;font-size:14px;"><strong>Recipient Names:</strong> ${escHtml(line.names.join(", "))}</p>` : ""}
          ${line.engraving.customPreviewUrl ? `<div style="margin-top:8px;"><img src="${escHtml(line.engraving.customPreviewUrl)}" alt="Proof artwork" style="max-height:180px;border:1px solid #ccc;border-radius:6px;padding:4px;" /></div>` : ""}
        </div>`;
      })
      .join("");

    win.document
      .write(`<!doctype html><html><head><title>Workshop Job Sheet · ${escHtml(payment.id)}</title>
      <style>body{font-family:system-ui,sans-serif;color:#1b0d0f;padding:24px;max-width:820px;margin:0 auto;}@media print{button{display:none;}}</style>
    </head><body>
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1b0d0f;padding-bottom:12px;margin-bottom:16px;">
        <div>
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8e6816;">TouchAwards Nairobi Workshop</p>
          <h1 style="margin:4px 0 0 0;font-size:22px;">Production & Engraving Job Sheet</h1>
        </div>
        <button onclick="window.print()" style="padding:8px 16px;background:#1b0d0f;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:600;">Print Sheet</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;background:#fbf7ef;padding:14px;border-radius:10px;margin-bottom:16px;font-size:13px;">
        <div>
          <p style="margin:0 0 4px 0;"><strong>Order ID:</strong> ${escHtml(payment.id)}</p>
          <p style="margin:0 0 4px 0;"><strong>Customer:</strong> ${escHtml(payment.contact.name)}${payment.contact.company ? ` (${escHtml(payment.contact.company)})` : ""}</p>
          <p style="margin:0;"><strong>Phone:</strong> ${escHtml(payment.contact.phone)}</p>
        </div>
        <div>
          <p style="margin:0 0 4px 0;"><strong>Delivery:</strong> ${escHtml(payment.contact.place)}${payment.contact.town ? ` · ${escHtml(payment.contact.town)}` : ""}</p>
          <p style="margin:0 0 4px 0;"><strong>Window:</strong> ${escHtml(payment.delivery_slot_name || "Standard")}</p>
          <p style="margin:0;"><strong>Event Date:</strong> ${escHtml(payment.contact.eventDate || "Not set")}</p>
        </div>
      </div>
      ${payment.proof_note ? `<p style="background:#fef3c7;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:14px;"><strong>Proof Note:</strong> ${escHtml(payment.proof_note)}</p>` : ""}
      ${payment.contact.note ? `<p style="background:#f3f4f6;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:14px;"><strong>Customer Note:</strong> ${escHtml(payment.contact.note)}</p>` : ""}
      ${lineRows}
    </body></html>`);
    win.document.close();
  }

  const selectFilter = (nextFilter: QueueFilter) => {
    setFilter(nextFilter);
    void navigate({
      search: {
        ...(nextFilter !== "all" ? { filter: nextFilter } : {}),
        ...(query.trim() ? { q: query.trim() } : {}),
      },
      replace: true,
    });
  };

  const primaryFilters: QueueFilter[] = [
    "paid_active",
    "proof",
    "production",
    "check",
    "out",
    "delivered",
    "payment_attention",
    "all",
  ];
  const secondaryFilters = queueFilters.filter((opt) => !primaryFilters.includes(opt.id));
  const isSecondaryActive = secondaryFilters.some((opt) => opt.id === filter);

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Touch Line Ltd · order desk"
        title="Orders & Bank Reconciliation"
        subtitle="Paystack-locked order pipeline: verify receipts, approve proofs, and trigger payouts."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={cleaningUnpaid}
              onClick={() => void handleCleanupUnpaid()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
            >
              <Sparkles className={cn("size-3.5 text-brass-deep", cleaningUnpaid && "animate-spin")} />
              {cleaningUnpaid ? "Syncing Paystack…" : "Sync & Clean Unpaid"}
            </button>
            <button
              type="button"
              onClick={() => setLedgerOpen((open) => !open)}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-brass/45 bg-cream px-3.5 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-brass"
            >
              <Landmark className="size-3.5 text-brass-deep" aria-hidden="true" />
              <span>Paystack &amp; Bank Payouts</span>
              {paystackSummary?.configured ? (
                <span className="rounded-full bg-paper-deep px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-soft">
                  {paystackSummary.isLiveKey ? "LIVE" : "TEST"}
                </span>
              ) : null}
              {ledgerOpen ? (
                <ChevronUp className="size-3.5 text-stone" />
              ) : (
                <ChevronDown className="size-3.5 text-stone" />
              )}
            </button>
          </div>
        }
      />

      {ledgerOpen && paystackSummary ? (
        <section
          aria-label="Paystack balance and bank settlements"
          className="rounded-2xl border border-line/85 bg-cream p-4 shadow-2xs sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line/70 bg-paper p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                Merchant Balance ({paystackSummary.isLiveKey ? "LIVE" : "TEST"})
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">
                {paystackSummary.balances.length
                  ? paystackSummary.balances
                      .map((b) => `${b.currency} ${b.balanceKes.toLocaleString()}`)
                      .join(" · ")
                  : paystackSummary.configured
                    ? "KES 0"
                    : "Unconfigured"}
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-paper p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                Confirmed Paid Orders
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-emerald-700">
                {kes(paystackSummary.reconciliation.confirmedKes)}
              </p>
              <p className="text-xs text-stone">
                {paystackSummary.reconciliation.confirmedCount} paid orders
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-paper p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                Awaiting Verification
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-amber-800">
                {kes(paystackSummary.reconciliation.pendingKes)}
              </p>
              <p className="text-xs text-stone">
                {paystackSummary.reconciliation.pendingCount} pending orders
              </p>
            </div>
          </div>

          {paystackSummary.settlements.length > 0 ? (
            <div className="mt-4 border-t border-line/70 pt-3">
              <p className="mb-2 text-xs font-semibold text-ink-soft">
                Recent Bank Settlements ({paystackSummary.settlements.length})
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {paystackSummary.settlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-line/70 bg-paper px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-mono text-[11px] text-brass-deep">#{s.id}</p>
                      <p className="text-stone">
                        {s.settlementDate
                          ? new Date(s.settlementDate).toLocaleDateString("en-KE")
                          : "Scheduled"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums text-ink">{kes(s.totalKes)}</p>
                      <p className="font-mono text-[10px] text-emerald-700 uppercase">{s.status}</p>
                    </div>
                  </div>
                ))}
              </div>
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
              placeholder="Search by customer name, phone, email, award, reference, or order ID…"
              className="min-h-11 w-full rounded-2xl border border-line/85 bg-cream pr-4 pl-10 text-sm text-ink placeholder:text-stone shadow-2xs focus:border-brass focus:outline-none"
            />
          </div>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter orders by status"
          >
            {queueFilters
              .filter((opt) => primaryFilters.includes(opt.id))
              .map((option) => {
                const active = filter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectFilter(option.id)}
                    className={cn(
                      "inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-all",
                      active
                        ? "border-[#712125] bg-[#712125] text-white shadow-2xs"
                        : "border-line/85 bg-cream text-ink-soft hover:border-brass/70 hover:text-ink",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            <select
              aria-label="More order status filters"
              value={isSecondaryActive ? filter : ""}
              onChange={(e) => {
                if (e.target.value) selectFilter(e.target.value as QueueFilter);
              }}
              className={cn(
                "min-h-9 rounded-full border px-3 text-xs font-semibold outline-none transition-colors",
                isSecondaryActive
                  ? "border-[#712125] bg-[#712125] text-white"
                  : "border-line/85 bg-cream text-ink-soft hover:border-brass/70",
              )}
            >
              <option value="" disabled>
                More stages…
              </option>
              {secondaryFilters.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-cream text-ink">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-stone" aria-live="polite">
            Showing {payments.length} of {totalCount} matching{" "}
            {totalCount === 1 ? "order" : "orders"}.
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

      {payments.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-line/85 bg-cream shadow-2xs">
          <div className="hidden grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)_minmax(0,1.3fr)_minmax(0,0.7fr)_minmax(0,1.05fr)_auto] items-center gap-4 border-b border-line/70 bg-paper/75 px-5 py-3 text-[11px] font-semibold tracking-wider text-stone uppercase lg:grid">
            <span>Order / Customer</span>
            <span>Delivery / Date</span>
            <span>Award &amp; Engraving</span>
            <span className="text-right">Amount</span>
            <span>Payment / Stage</span>
            <span className="text-right">Actions</span>
          </div>

          <ul className="divide-y divide-line/65">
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
              const isExpanded = expandedOrderId === payment.id;
              const firstLine = payment.lines[0];
              const firstWording = firstLine
                ? firstLine.names.length > 0
                  ? `${firstLine.names.length} recipient ${firstLine.names.length === 1 ? "name" : "names"}`
                  : firstLine.engraving.lines.filter(Boolean).join(" / ") || "Wording pending"
                : "";

              return (
                <li key={payment.id} className="transition-colors hover:bg-paper/45">
                  <div className="grid items-center gap-3 px-4 py-3.5 sm:px-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)_minmax(0,1.3fr)_minmax(0,0.7fr)_minmax(0,1.05fr)_auto] lg:gap-4">
                    {/* Col 1: Order / Customer */}
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-stone">
                        #{payment.id.slice(0, 8)} ·{" "}
                        {new Date(payment.created_at).toLocaleDateString("en-KE")}
                      </p>
                      <p className="truncate text-sm font-semibold text-ink">
                        {payment.contact.name}
                      </p>
                      {payment.contact.company ? (
                        <p className="truncate text-xs text-ink-soft">{payment.contact.company}</p>
                      ) : null}
                    </div>

                    {/* Col 2: Delivery / Event */}
                    <div className="min-w-0 text-xs text-ink-soft">
                      <p className="truncate font-medium text-ink">
                        {payment.contact.place === "pickup"
                          ? "Park Towers pickup"
                          : payment.contact.place === "upcountry"
                            ? `Upcountry${payment.contact.town ? ` · ${payment.contact.town}` : ""}`
                            : "Nairobi delivery"}
                      </p>
                      <p className="truncate text-stone">{payment.contact.phone}</p>
                      {payment.contact.eventDate ? (
                        <p className="inline-flex items-center gap-1 text-[11px] text-brass-deep">
                          <CalendarClock className="size-3" aria-hidden="true" />
                          {payment.contact.eventDate}
                        </p>
                      ) : null}
                    </div>

                    {/* Col 3: Award & Engraving */}
                    <div className="min-w-0 text-xs">
                      <p className="truncate font-medium text-ink">
                        {itemCount}×{" "}
                        {payment.lines
                          .map((line) => getProduct(line.slug, products)?.name ?? line.slug)
                          .join(", ")}
                      </p>
                      <p className="mt-0.5 truncate text-stone">{firstWording}</p>
                    </div>

                    {/* Col 4: Amount */}
                    <div className="lg:text-right">
                      <p className="text-sm font-bold tabular-nums text-ink">
                        {kes(payment.total_kes)}
                      </p>
                      <p className="text-[11px] tabular-nums text-stone">
                        Paid {kes(payment.amount_paid_kes)}
                      </p>
                    </div>

                    {/* Col 5: Payment & Stage */}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            payment.payment_status === "success"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : payment.payment_status === "failed"
                                ? "border-red-300 bg-red-50 text-red-800"
                                : "border-amber-300 bg-amber-50 text-amber-800",
                          )}
                        >
                          {statusLabels[payment.payment_status]}
                        </span>
                        <span className="rounded-full border border-brass/50 bg-paper px-2 py-0.5 text-[11px] font-medium text-brass-deep">
                          {statusLabels[payment.fulfillment_status] ?? payment.fulfillment_status}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[10px] text-emerald-700/90">
                        {payment.payment_reference}
                      </p>
                    </div>

                    {/* Col 6: Clean Actions */}
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {payment.payment_status !== "success" ? (
                        <button
                          type="button"
                          disabled={busyOrder === payment.id}
                          onClick={() => void verifyPayment(payment.id)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-brass px-2.5 text-xs font-semibold text-[#230c0f] hover:bg-[#d8ab43] disabled:opacity-50"
                        >
                          <RefreshCw
                            className={cn("size-3", busyOrder === payment.id && "animate-spin")}
                            aria-hidden="true"
                          />
                          Verify
                        </button>
                      ) : primaryAction ? (
                        <button
                          type="button"
                          disabled={busyOrder === payment.id}
                          onClick={() => void changeStatus(payment.id, primaryAction.status)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-[#712125] px-2.5 text-xs font-semibold text-white hover:bg-[#5a171a] disabled:opacity-50"
                        >
                          {primaryAction.label}
                          <ArrowRight className="size-3" />
                        </button>
                      ) : null}

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedOrderId(isExpanded ? null : payment.id)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-line bg-paper px-2.5 text-xs font-medium text-ink hover:border-brass"
                      >
                        {isExpanded ? "Hide" : "View"}
                        {isExpanded ? (
                          <ChevronUp className="size-3.5 text-stone" />
                        ) : (
                          <ChevronDown className="size-3.5 text-stone" />
                        )}
                      </button>

                      {payment.payment_status !== "success" ? (
                        confirmDeleteOrderId === payment.id ? (
                          <div className="flex items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-2 py-1 text-[11px] text-red-900">
                            <button
                              type="button"
                              disabled={busyOrder === payment.id}
                              onClick={() => void handleDeleteUnpaid(payment.id)}
                              className="rounded bg-red-700 px-1.5 py-0.5 font-semibold text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteOrderId(null)}
                              className="px-1 text-stone"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete unpaid order ${payment.id}`}
                            title="Delete unpaid checkout attempt"
                            disabled={busyOrder === payment.id}
                            onClick={() => setConfirmDeleteOrderId(payment.id)}
                            className="grid size-9 place-items-center rounded-xl border border-line/80 bg-paper text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        )
                      ) : null}
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="border-t border-line/70 bg-paper/45 px-4 py-4 sm:px-5">
                      {payment.proof_note ? (
                        <p className="mb-3 rounded-xl border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-950">
                          Customer proof note: “{payment.proof_note}”
                        </p>
                      ) : null}
                      {payment.refund_status ? (
                        <p
                          className={cn(
                            "mb-3 rounded-xl border px-3 py-2 text-xs font-medium",
                            payment.refund_status === "submitted"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-amber-300 bg-amber-50 text-amber-950",
                          )}
                        >
                          Paystack refund ({payment.refund_status}): {payment.refund_message}
                        </p>
                      ) : null}

                      {/* Secondary workflow, retry email & reversal bar */}
                      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-line/60 pb-3">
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
                        {payment.payment_status === "success" &&
                        payment.fulfillment_status !== "cancelled" &&
                        payment.fulfillment_status !== "refunded" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            className="rounded-xl px-2.5 text-xs text-[#712125] hover:bg-[#712125]/10"
                            disabled={busyOrder === payment.id}
                            onClick={() => setConciergeModalOrder(payment)}
                          >
                            <HeartHandshake className="size-3.5" aria-hidden="true" />
                            Blank Unavailable? Offer Swap
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          className="rounded-xl px-2.5 text-xs text-ink hover:bg-paper"
                          disabled={busyOrder === payment.id}
                          onClick={() => setReconcileModalOrder(payment)}
                        >
                          <FileCheck2 className="size-3.5 text-brass-deep" aria-hidden="true" />
                          Convert Status with Proof
                        </Button>
                        {payment.fulfillment_status !== "cancelled" &&
                        payment.fulfillment_status !== "refunded" ? (
                          payment.payment_status === "success" ? (
                            <Button
                              type="button"
                              variant="ghost"
                              className="rounded-xl px-2.5 text-xs text-amber-800 hover:bg-amber-50"
                              disabled={busyOrder === payment.id}
                              onClick={() =>
                                setReversalModalOrder({ order: payment, mode: "refunded" })
                              }
                            >
                              <RotateCcw className="size-3.5" aria-hidden="true" />
                              Cancel / Refund
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              className="rounded-xl px-2.5 text-xs text-red-700 hover:bg-red-50"
                              disabled={busyOrder === payment.id}
                              onClick={() =>
                                setReversalModalOrder({ order: payment, mode: "cancelled" })
                              }
                            >
                              <XCircle className="size-3.5" aria-hidden="true" />
                              Cancel order
                            </Button>
                          )
                        ) : null}
                      </div>

                      <div className="grid gap-5 lg:grid-cols-2">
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
                                {payment.channel ??
                                  payment.provider_status ??
                                  "Awaiting confirmation"}
                              </dd>
                            </div>
                          </dl>
                        </section>

                        <section aria-label="Award and engraving details">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-sm font-medium">Awards &amp; engraving spec</h2>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => printWorkshopSlip(payment)}
                                className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:border-brass"
                              >
                                <Printer className="size-3" />
                                Print job sheet
                              </button>
                              <Link
                                to="/proof/$orderId"
                                params={{ orderId: payment.id }}
                                search={{ reference: payment.payment_reference }}
                                className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:border-brass"
                              >
                                Customer proof <ExternalLink className="size-3" />
                              </Link>
                              {payment.contact.phone ? (
                                <>
                                  <a
                                    href={`https://wa.me/${cleanWaPhone(payment.contact.phone)}?text=${encodeURIComponent(
                                      `Hello ${payment.contact.name}, your TouchAwards proof for order ${payment.id} is ready to review: ${window.location.origin}/proof/${payment.id}?reference=${payment.payment_reference}`,
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-cream"
                                  >
                                    <MessageCircle className="size-3" />
                                    Send proof WhatsApp
                                  </a>
                                  <a
                                    href={waLink(
                                      `Hello ${payment.contact.name}, regarding your TouchAwards order ${payment.id} proof.`,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:border-brass"
                                  >
                                    <MessageCircle className="size-3" />
                                    Desk WA
                                  </a>
                                </>
                              ) : null}
                            </div>
                          </div>
                          {payment.payment_status === "success" ? (
                            <div className="mt-3 rounded-xl border border-line/70 bg-paper p-3">
                              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                                <Camera className="size-3.5 text-brass-deep" aria-hidden="true" />
                                Pre-dispatch QC photo proof (shown to customer on order tracker)
                              </p>
                              <AdminImageUploader
                                primaryUrl={payment.pre_dispatch_photo_url}
                                galleryUrls={
                                  payment.pre_dispatch_photo_url
                                    ? [payment.pre_dispatch_photo_url]
                                    : []
                                }
                                onChange={(nextPrimary) =>
                                  void handlePreDispatchPhoto(payment.id, nextPrimary)
                                }
                                folder="products"
                              />
                            </div>
                          ) : null}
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
                                    <p className="mt-1 text-xs">
                                      Recipients: {line.names.join(", ")}
                                    </p>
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
                                          {line.engraving.customizationPayload
                                            ?.customization_type ?? "Custom"}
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
                                  Email to {notice.recipient}: {notice.status} ·{" "}
                                  {notice.attempts ?? 0} attempt(s)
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
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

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

      {reversalModalOrder ? (
        <AdminReversalModal
          order={{
            id: reversalModalOrder.order.id,
            totalKes: reversalModalOrder.order.total_kes,
            amountPaidKes: reversalModalOrder.order.amount_paid_kes,
            paymentStatus: reversalModalOrder.order.payment_status,
            customerName: reversalModalOrder.order.contact.name,
          }}
          initialMode={reversalModalOrder.mode}
          onClose={() => setReversalModalOrder(null)}
          onDone={refresh}
        />
      ) : null}

      {reconcileModalOrder ? (
        <AdminReconcileModal
          order={{
            id: reconcileModalOrder.id,
            fulfillmentStatus: reconcileModalOrder.fulfillment_status,
            paymentStatus: reconcileModalOrder.payment_status,
            totalKes: reconcileModalOrder.amount_paid_kes || reconcileModalOrder.total_kes,
          }}
          onClose={() => setReconcileModalOrder(null)}
          onDone={refresh}
        />
      ) : null}

      {conciergeModalOrder ? (
        <AdminConciergeSwapModal
          order={{
            id: conciergeModalOrder.id,
            customerName: conciergeModalOrder.contact.name,
            customerPhone: conciergeModalOrder.contact.phone,
          }}
          products={products}
          onClose={() => setConciergeModalOrder(null)}
        />
      ) : null}
    </div>
  );
}
