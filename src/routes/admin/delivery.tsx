import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import { getProduct } from "@/lib/catalog";
import {
  listAdminDeliveryOrders,
  setAdminOrderStatus,
} from "@/lib/payments/admin-functions";
import { kes } from "@/lib/utils";

type DeliveryOrder = Awaited<ReturnType<typeof listAdminDeliveryOrders>>[number];
type DeliveryFilter = "all" | "check" | "out" | "delivered";

const deliveryFilters: { id: DeliveryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "check", label: "Ready to dispatch" },
  { id: "out", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];

const statusLabels = {
  check: "Quality check",
  out: "Out for delivery",
  delivered: "Delivered",
} as const;

const placeLabels: Record<string, string> = {
  nairobi: "Nairobi delivery",
  upcountry: "Upcountry delivery",
  pickup: "Customer pickup",
};

function matchesDeliveryFilter(order: DeliveryOrder, filter: DeliveryFilter) {
  return filter === "all" || order.fulfillment_status === filter;
}

function matchesDeliverySearch(order: DeliveryOrder, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return true;
  return [
    order.id,
    order.name,
    order.phone,
    order.place,
    order.town,
    order.event_date,
    ...order.lines.flatMap((line) => [line.slug, ...line.names]),
  ]
    .join(" ")
    .toLocaleLowerCase()
    .includes(normalizedQuery);
}

export const Route = createFileRoute("/admin/delivery")({
  component: AdminDeliveryPage,
  head: () => ({
    meta: [
      { title: "Production handoff & delivery · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminDeliveryPage() {
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<DeliveryFilter>("all");
  const [query, setQuery] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOrders(await listAdminDeliveryOrders());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Delivery records could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visibleOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          matchesDeliveryFilter(order, filter) && matchesDeliverySearch(order, query),
      ),
    [orders, filter, query],
  );
  const counts = useMemo(
    () => ({
      check: orders.filter((order) => order.fulfillment_status === "check").length,
      out: orders.filter((order) => order.fulfillment_status === "out").length,
      delivered: orders.filter((order) => order.fulfillment_status === "delivered").length,
    }),
    [orders],
  );

  async function advanceDelivery(order: DeliveryOrder) {
    const status = order.fulfillment_status === "check" ? "out" : "delivered";
    setBusyOrder(order.id);
    try {
      await setAdminOrderStatus({ data: { orderId: order.id, status } });
      toast.success(
        status === "out" ? "Order marked out for delivery." : "Delivery marked complete.",
      );
      await refresh();
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "The delivery status could not be updated.",
      );
    } finally {
      setBusyOrder("");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Operations · production handoff</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Delivery queue</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Paid orders in quality check, in transit, or recently delivered. This workflow records
            delivery status and destination; it does not yet track riders or live location.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading delivery records…</p> : null}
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

      {!loading && !error ? (
        <>
          <section aria-label="Delivery summary" className="mt-8 grid grid-cols-3 gap-3">
            {[
              { label: "Ready to dispatch", value: counts.check },
              { label: "Out for delivery", value: counts.out },
              { label: "Delivered", value: counts.delivered },
            ].map((item) => (
              <div key={item.label} className="border border-line bg-cream p-4">
                <p className="text-xs text-ink-soft">{item.label}</p>
                <p className="mt-1 font-display text-3xl tabular-nums">{item.value}</p>
              </div>
            ))}
          </section>

          <section aria-label="Search and filter delivery records" className="mt-7">
            <label htmlFor="admin-delivery-search" className="sr-only">
              Search by recipient, phone, order ID, or destination
            </label>
            <input
              id="admin-delivery-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search recipient, phone, order ID, or destination"
              className="min-h-12 w-full border border-line bg-cream px-4 text-base text-ink placeholder:text-stone focus:border-brass focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter delivery status">
              {deliveryFilters.map((option) => {
                const count = orders.filter((order) =>
                  matchesDeliveryFilter(order, option.id),
                ).length;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={filter === option.id}
                    onClick={() => setFilter(option.id)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass ${
                      filter === option.id
                        ? "border-ink bg-ink text-cream"
                        : "border-line bg-cream text-ink-soft hover:border-brass hover:text-ink"
                    }`}
                  >
                    {option.label}
                    <span className="tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-ink-soft" aria-live="polite">
              {visibleOrders.length} {visibleOrders.length === 1 ? "order" : "orders"} shown
            </p>
            {orders.length === 200 ? (
              <p className="mt-2 text-xs text-stone">
                Showing up to 200 delivery records, prioritized by stage and recency. Search and
                filters apply to this loaded set.
              </p>
            ) : null}
          </section>

          {orders.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No paid orders are currently in quality check, transit, or completed delivery.
            </p>
          ) : visibleOrders.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No delivery records match this search and status.
            </p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {visibleOrders.map((order) => {
                const itemCount = order.lines.reduce((sum, line) => sum + line.qty, 0);
                const nextLabel =
                  order.fulfillment_status === "check"
                    ? "Mark out for delivery"
                    : "Confirm delivered";
                return (
                  <li
                    key={order.id}
                    className="grid gap-4 border border-line bg-cream p-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-center sm:p-5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl">{order.name || "Unnamed recipient"}</h2>
                        <span className="rounded-full border border-brass px-2.5 py-1 text-xs text-brass-deep">
                          {statusLabels[order.fulfillment_status]}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-xs text-ink-soft">
                        Order {order.id} · {new Date(order.created_at).toLocaleDateString("en-KE")}
                      </p>
                      <p className="mt-2 text-sm text-ink-soft">
                        {itemCount} {itemCount === 1 ? "award" : "awards"} ·{" "}
                        {order.lines
                          .map((line) => getProduct(line.slug)?.name ?? line.slug)
                          .join(", ")}
                      </p>
                    </div>
                    <div className="grid gap-1 text-sm text-ink-soft">
                      {order.phone ? (
                        <a className="w-fit underline" href={`tel:${order.phone}`}>
                          {order.phone}
                        </a>
                      ) : null}
                      <p>
                        {placeLabels[order.place] ?? order.place}
                        {order.town ? ` · ${order.town}` : ""}
                      </p>
                      <p>Event date: {order.event_date || "Not set"}</p>
                      <p className="tabular-nums">
                        Paid {kes(order.amount_paid_kes)} · Total {kes(order.total_kes)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {order.fulfillment_status !== "delivered" ? (
                        <Button
                          variant="ghost"
                          disabled={busyOrder === order.id}
                          onClick={() => void advanceDelivery(order)}
                        >
                          {busyOrder === order.id ? "Updating…" : nextLabel}
                        </Button>
                      ) : null}
                      <Link
                        to="/admin/payments"
                        className="inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
                      >
                        Order details
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
