import { createFileRoute, Link } from "@tanstack/react-router";
import { ORDER_STAGES, useShop, useShopReady } from "@/lib/store";
import { formatDay, kes } from "@/lib/utils";

export const Route = createFileRoute("/orders/")({
  component: OrdersPage,
  head: () => ({
    meta: [{ title: "Your orders · TouchAwards" }, { name: "robots", content: "noindex,nofollow" }],
  }),
});

function OrdersPage() {
  const ready = useShopReady();
  const orders = useShop((s) => s.orders);
  const quotes = useShop((s) => s.quotes);

  if (!ready)
    return <p className="px-4 py-16 text-sm text-stone">Opening orders on this device…</p>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl">Orders on this device</h1>
      <p className="mt-3 text-sm text-ink-soft">
        There is no account yet. Orders and quotes stay in this browser. Clearing the site data
        clears them.
      </p>
      {orders.length === 0 ? (
        <p className="mt-8 text-ink-soft">
          None yet.{" "}
          <Link to="/shop" className="underline">
            Find an award
          </Link>
        </p>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {orders.map((order) => {
            const stage = ORDER_STAGES.find((item) => item.id === order.status);
            return (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-display text-xl">{order.id}</p>
                  <p className="text-sm text-stone">
                    {formatDay(new Date(order.createdAt))} ·{" "}
                    {stage?.label ??
                      (order.status === "change" ? "Change requested" : order.status)}{" "}
                    · {kes(order.total)}
                  </p>
                </div>
                <div className="flex gap-3 text-sm">
                  <Link
                    to="/proof/$orderId"
                    params={{ orderId: order.id }}
                    search={order.paymentReference ? { reference: order.paymentReference } : {}}
                    className="underline"
                  >
                    Proof
                  </Link>
                  <Link
                    to="/orders/$orderId"
                    params={{ orderId: order.id }}
                    search={order.paymentReference ? { reference: order.paymentReference } : {}}
                    className="underline"
                  >
                    Track
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {quotes.length > 0 ? (
        <div className="mt-12">
          <h2 className="font-display text-2xl">Quote requests</h2>
          <ul className="mt-4 grid gap-3">
            {quotes.map((quote) => (
              <li
                key={quote.id}
                className="border border-line bg-cream p-4 text-sm whitespace-pre-wrap"
              >
                <p className="font-medium">{quote.id}</p>
                {quote.summary}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
