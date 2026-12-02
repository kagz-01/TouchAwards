import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import {
  listAdminPayments,
  resendAdminPaymentNotice,
  setAdminOrderStatus,
} from "@/lib/payments/admin-functions";
import { queueFilters, type QueueFilter } from "@/lib/payments/admin-view";
import type { OrderStatus } from "@/lib/store";
import { cn, kes } from "@/lib/utils";

type AdminStatus = Exclude<OrderStatus, "received">;
type AdminPayment = Awaited<ReturnType<typeof listAdminPayments>>["records"][number];
const PAGE_SIZE = 100;

const nextStatuses: Partial<Record<OrderStatus, AdminStatus[]>> = {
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
  proof: "Proof",
  change: "Change requested",
  approved: "Approved",
  production: "In production",
  check: "Quality check",
  out: "Out for delivery",
  delivered: "Delivered",
};

export const Route = createFileRoute("/admin/payments")({
  component: AdminPaymentsPage,
  head: () => ({
    meta: [
      { title: "Payment & orders admin · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminPaymentsPage() {
  const { products } = useCatalog();
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<QueueFilter>("all");
  const requestId = useRef(0);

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
        const result = await listAdminPayments({
          data: { offset, limit: PAGE_SIZE, filter, query },
        });
        if (currentRequestId !== requestId.current) return;
        setPayments((current) => (append ? [...current, ...result.records] : result.records));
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Eyebrow>Touch Line Ltd · order desk</Eyebrow>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Orders & fulfilment</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Find an order, handle payment follow-up, and move paid awards through proof and
            production. Only allowlisted admin accounts can access these records.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading payment records…</p> : null}
      {error ? (
        <p role="alert" className="mt-8 border border-brass bg-cream p-4 text-sm">
          {error}
          {error.includes("authorized admin") ||
          error.includes("not allowed") ||
          error.includes("Unauthorized") ||
          error.includes("Auth is disabled")
            ? " Enable production sign-in and configure the ADMIN_EMAILS allowlist."
            : ""}
          {error.includes("authorized admin") ||
          error.includes("Unauthorized") ||
          error.includes("Auth is disabled") ? (
            <Link to="/login" className="ml-1 underline">
              Sign in
            </Link>
          ) : null}
        </p>
      ) : null}
      {!error ? (
        <section aria-label="Search and filter orders" className="mt-7">
          <label htmlFor="admin-order-search" className="sr-only">
            Search orders by name, phone, email, award, reference, or order ID
          </label>
          <input
            id="admin-order-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, phone, email, award, reference, or order ID"
            className="min-h-12 w-full border border-line bg-cream px-4 text-base text-ink placeholder:text-stone focus:border-brass focus:outline-none"
          />
          <div
            className="mt-3 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter orders by status"
          >
            {queueFilters.map((option) => {
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                    filter === option.id
                      ? "border-ink bg-ink text-cream"
                      : "border-line bg-cream text-ink-soft hover:border-brass hover:text-ink",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-ink-soft" aria-live="polite">
            Showing {payments.length} of {totalCount} matching orders. Search covers all order
            history.
          </p>
        </section>
      ) : null}

      {!loading && !error && totalCount === 0 ? (
        <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
          {filter === "all" && !query.trim()
            ? "No payment records yet."
            : "No orders match this search and status. Try another filter or search term."}
        </p>
      ) : null}

      <ul className="mt-5 grid gap-4">
        {payments.map((payment) => {
          const transitions =
            payment.payment_status === "success" &&
            payment.fulfillment_status !== "awaiting_payment"
              ? (nextStatuses[payment.fulfillment_status] ?? [])
              : [];
          const notifications = payment.notifications;
          const events = payment.events;
          const itemCount = payment.lines.reduce((sum, line) => sum + line.qty, 0);

          return (
            <li key={payment.id} className="border border-line bg-cream p-4 sm:p-5">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-xl">{payment.contact.name}</p>
                    <span className="rounded-full border border-line px-2.5 py-1 text-xs">
                      {statusLabels[payment.payment_status]}
                    </span>
                    <span className="rounded-full border border-brass px-2.5 py-1 text-xs text-brass-deep">
                      {statusLabels[payment.fulfillment_status] ?? payment.fulfillment_status}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-xs text-ink-soft">
                    Order {payment.id} · {new Date(payment.created_at).toLocaleString("en-KE")}
                  </p>
                  <p className="mt-2 text-sm text-ink-soft">
                    {itemCount} {itemCount === 1 ? "award" : "awards"} ·{" "}
                    {payment.lines
                      .map((line) => getProduct(line.slug, products)?.name ?? line.slug)
                      .join(", ")}
                  </p>
                  {payment.delivery_slot_name ? (
                    <p className="mt-1 text-xs text-ink-soft">
                      Delivery window: {payment.delivery_slot_name} ·{" "}
                      {kes(payment.delivery_fee_kes)}
                    </p>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm lg:border-l lg:border-line lg:pl-5">
                  <div>
                    <p className="text-xs text-stone">Order total</p>
                    <p className="mt-1 font-medium tabular-nums">{kes(payment.total_kes)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-stone">Paid so far</p>
                    <p className="mt-1 font-medium tabular-nums">{kes(payment.amount_paid_kes)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {transitions.length ? (
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <span className="sr-only">Move order to next status</span>
                      <select
                        aria-label={`Move order ${payment.id} to next status`}
                        className="min-h-11 min-w-0 border border-line bg-paper px-3 text-sm"
                        value=""
                        disabled={busyOrder === payment.id}
                        onChange={(event) => {
                          const next = event.target.value as AdminStatus;
                          if (next) void changeStatus(payment.id, next);
                        }}
                      >
                        <option value="" disabled>
                          Next step…
                        </option>
                        {transitions.map((status) => (
                          <option key={status} value={status}>
                            {statusLabels[status]}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  {notifications.some((notice) => notice.status !== "sent") ? (
                    <Button
                      variant="ghost"
                      className="px-3"
                      disabled={busyOrder === payment.id}
                      onClick={() => void retryNotice(payment.id)}
                    >
                      Retry email
                    </Button>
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
                    <h2 className="text-sm font-medium">Awards & engraving</h2>
                    <ul className="mt-2 grid gap-2 text-sm text-ink-soft">
                      {payment.lines.map((line) => (
                        <li key={line.id}>
                          <p>
                            {line.qty} × {getProduct(line.slug, products)?.name ?? line.slug}
                          </p>
                          {line.names.length ? <p>Recipients: {line.names.join(", ")}</p> : null}
                          {line.engraving.lines.filter(Boolean).length ? (
                            <p>Engraving: {line.engraving.lines.filter(Boolean).join(" / ")}</p>
                          ) : null}
                        </li>
                      ))}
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
