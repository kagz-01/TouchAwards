import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BackLink, Button, Eyebrow } from "@/components/ui";
import {
  listAdminPayments,
  resendAdminPaymentNotice,
  setAdminOrderStatus,
} from "@/lib/payments/admin-functions";
import type { OrderStatus } from "@/lib/store";
import { kes } from "@/lib/utils";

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
  success: "Paid",
  failed: "Payment failed",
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
      <BackLink to="/shop" label="Back to storefront" className="mb-5" preferHistory={false} />
      <Eyebrow>Touch Line Ltd · order desk</Eyebrow>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Payments & orders</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Verified Paystack payments, customer details, proof decisions, and notification history.
            Only allowlisted admin accounts can access these records.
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

      <ul className="mt-8 grid gap-5">
        {payments.map((payment) => {
          const transitions =
            payment.payment_status === "success"
              ? (nextStatuses[payment.fulfillment_status as OrderStatus] ?? [])
              : [];
          const notifications = payment.notifications;
          const events = payment.events;

          return (
            <li key={payment.id} className="border border-line bg-cream p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-2xl">{payment.contact.name}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    Order {payment.id} · {new Date(payment.created_at).toLocaleString("en-KE")}
                  </p>
                  <p className="mt-1 text-sm">
                    <a className="underline" href={`mailto:${payment.contact.email}`}>
                      {payment.contact.email}
                    </a>
                    {" · "}
                    <a className="underline" href={`tel:${payment.contact.phone}`}>
                      {payment.contact.phone}
                    </a>
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-medium">{statusLabels[payment.payment_status]}</p>
                  <p className="text-stone">
                    {statusLabels[payment.fulfillment_status] ?? payment.fulfillment_status}
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid gap-x-6 gap-y-2 border-y border-line py-4 text-sm sm:grid-cols-2">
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
                <div className="flex justify-between gap-3">
                  <dt>Delivery</dt>
                  <dd>
                    {payment.contact.place}
                    {payment.contact.town ? ` · ${payment.contact.town}` : ""}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Event date</dt>
                  <dd>{payment.contact.eventDate || "Not set"}</dd>
                </div>
              </dl>

              <div className="mt-4">
                <h2 className="text-sm font-medium">Items & engraving</h2>
                <ul className="mt-2 grid gap-2 text-sm text-ink-soft">
                  {payment.lines.map((line) => (
                    <li key={line.id}>
                      {line.qty} × {line.slug}
                      {line.names.length ? ` · ${line.names.join(", ")}` : ""}
                      {line.engraving.lines.filter(Boolean).length
                        ? ` · ${line.engraving.lines.filter(Boolean).join(" / ")}`
                        : ""}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {transitions.length ? (
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    Move status
                    <select
                      className="min-h-11 border border-line bg-paper px-3"
                      value=""
                      disabled={busyOrder === payment.id}
                      onChange={(event) => {
                        const next = event.target.value as AdminStatus;
                        if (next) void changeStatus(payment.id, next);
                      }}
                    >
                      <option value="" disabled>
                        Select next status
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
                    disabled={busyOrder === payment.id}
                    onClick={() => void retryNotice(payment.id)}
                  >
                    Retry admin email
                  </Button>
                ) : null}
              </div>

              {notifications.length ? (
                <div className="mt-4 text-xs text-stone">
                  {notifications.map((notice) => (
                    <p key={notice.recipient}>
                      Email to {notice.recipient}: {notice.status} · {notice.attempts ?? 0}{" "}
                      attempt(s)
                      {notice.lastError ? ` · ${notice.lastError}` : ""}
                    </p>
                  ))}
                </div>
              ) : null}
              {events.length ? (
                <details className="mt-4 text-xs text-stone">
                  <summary className="cursor-pointer">
                    Order and payment history ({events.length})
                  </summary>
                  <ol className="mt-2 grid gap-1">
                    {events.map((event, index) => (
                      <li key={`${event.eventType}-${event.createdAt}-${index}`}>
                        {event.createdAt ? new Date(event.createdAt).toLocaleString("en-KE") : ""}
                        {" · "}
                        {event.actor} · {event.eventType}
                        {event.details ? ` · ${JSON.stringify(event.details)}` : ""}
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
