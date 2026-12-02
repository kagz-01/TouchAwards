import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import { getProduct } from "@/lib/catalog";
import {
  listAdminPayments,
  resendAdminPaymentNotice,
  setAdminOrderStatus,
} from "@/lib/payments/admin-functions";
import {
  getOrderMetrics,
  matchesFilter,
  matchesSearch,
  queueFilters,
  type QueueFilter,
} from "@/lib/payments/admin-view";
import type { OrderStatus } from "@/lib/store";
import { cn, kes } from "@/lib/utils";

type AdminStatus = Exclude<OrderStatus, "received">;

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
  const [payments, setPayments] = useState<Awaited<ReturnType<typeof listAdminPayments>>>([]);
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<QueueFilter>("all");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPayments(await listAdminPayments());
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Admin payment records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visiblePayments = useMemo(
    () =>
      payments.filter(
        (payment) =>
          matchesFilter(payment, filter) && matchesSearch(payment, normalizedQuery),
      ),
    [payments, filter, normalizedQuery],
  );
  const orderMetrics = useMemo(() => getOrderMetrics(payments), [payments]);

  useEffect(() => {
    void refresh();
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
      {!loading && !error && payments.length === 0 ? (
        <p className="mt-8 border border-line p-5 text-sm text-ink-soft">No payment records yet.</p>
      ) : null}

      {!error && payments.length > 0 ? (
        <>
          <section aria-label="Order attention summary" className="mt-7">
            <p className="mb-3 text-xs text-stone">
              Showing the latest {payments.length} order records. Counts update when you refresh.
            </p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {orderMetrics.map((metric) => (
                <div key={metric.label} className="border border-line bg-cream p-4">
                  <p className="text-xs text-ink-soft">{metric.label}</p>
                  <p className="mt-1 font-display text-3xl tabular-nums">{metric.value}</p>
                </div>
              ))}
            </div>
          </section>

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
                const count = payments.filter((payment) => matchesFilter(payment, option.id)).length;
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
                    <span className="tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-ink-soft" aria-live="polite">
              {visiblePayments.length} {visiblePayments.length === 1 ? "order" : "orders"} shown
            </p>
          </section>
        </>
      ) : null}

      {!loading && !error && payments.length > 0 && visiblePayments.length === 0 ? (
        <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
          No orders match this search and status. Try another filter or search term.
        </p>
      ) : null}

      <ul className="mt-5 grid gap-4">
        {visiblePayments.map((payment) => {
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
                      .map((line) => getProduct(line.slug)?.name ?? line.slug)
                      .join(", ")}
                  </p>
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
                      <a className="w-fit break-all underline" href={`mailto:${payment.contact.email}`}>
                        {payment.contact.email}
                      </a>
                      {payment.contact.company ? <p>{payment.contact.company}</p> : null}
                      <p>
                        {payment.contact.place}
                        {payment.contact.town ? ` · ${payment.contact.town}` : ""}
                      </p>
                      <p>Event date: {payment.contact.eventDate || "Not set"}</p>
                      {payment.contact.note ? (
                        <p className="mt-2 whitespace-pre-wrap">Customer note: {payment.contact.note}</p>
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
                        <dd>{payment.channel ?? payment.provider_status ?? "Awaiting confirmation"}</dd>
                      </div>
                    </dl>
                  </section>

                  <section aria-label="Award and engraving details">
                    <h2 className="text-sm font-medium">Awards & engraving</h2>
                    <ul className="mt-2 grid gap-2 text-sm text-ink-soft">
                      {payment.lines.map((line) => (
                        <li key={line.id}>
                          <p>
                            {line.qty} × {getProduct(line.slug)?.name ?? line.slug}
                          </p>
                          {line.names.length ? <p>Recipients: {line.names.join(", ")}</p> : null}
                          {line.engraving.lines.filter(Boolean).length ? (
                            <p>
                              Engraving: {line.engraving.lines.filter(Boolean).join(" / ")}
                            </p>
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
    </div>
  );
}
