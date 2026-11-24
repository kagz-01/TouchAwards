import { createFileRoute, Link } from "@tanstack/react-router";
import { BackLink } from "@/components/ui";
import { waLink } from "@/lib/brand";
import { ORDER_STAGES, useShop, useShopReady, type OrderStatus } from "@/lib/store";
import { formatDay, kes } from "@/lib/utils";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  approved: "production",
  production: "check",
  check: "out",
  out: "delivered",
};

export const Route = createFileRoute("/orders/$orderId")({
  component: OrderPage,
  head: () => ({
    meta: [
      { title: "Order · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function OrderPage() {
  const { orderId } = Route.useParams();
  const ready = useShopReady();
  const order = useShop((s) => s.orders.find((item) => item.id === orderId));
  const setStatus = useShop((s) => s.setStatus);

  if (!ready) return <p className="px-4 py-16 text-sm text-stone">Opening the order…</p>;
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">That order is not on this device.</h1>
        <Link to="/orders" className="mt-4 inline-block underline">All orders</Link>
      </div>
    );
  }

  const current = order.status === "change" ? "proof" : order.status;
  const index = ORDER_STAGES.findIndex((stage) => stage.id === current);
  const next = NEXT[order.status];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <BackLink to="/orders" label="Back to orders" className="mb-4" />
      <p className="text-xs tracking-widest text-brass uppercase">{order.id}</p>
      <h1 className="mt-2 font-display text-4xl">
        {order.status === "change" ? "Waiting on a wording change" : ORDER_STAGES[index]?.label}
      </h1>
      <p className="mt-3 text-sm text-ink-soft">
        {order.contact.name}
        {order.contact.company ? `, ${order.contact.company}` : ""} · {kes(order.total)}
        {order.dueNow !== order.total ? ` · deposit ${kes(order.dueNow)}` : ""} · {formatDay(new Date(order.createdAt))}
      </p>
      <p className="mt-1 text-sm text-stone">{order.payDetail}</p>

      <ol className="mt-8 grid gap-0">
        {ORDER_STAGES.map((stage, stageIndex) => {
          const state = stageIndex < index ? "done" : stageIndex === index ? "now" : "later";
          return (
            <li key={stage.id} className="grid grid-cols-[1.25rem_1fr] gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={
                    state === "later"
                      ? "mt-1 size-3 rounded-full border border-line bg-paper"
                      : "mt-1 size-3 rounded-full bg-brass"
                  }
                />
                {stageIndex < ORDER_STAGES.length - 1 ? <span className="w-px flex-1 bg-line" /> : null}
              </div>
              <div className="pb-6">
                <p className={state === "now" ? "font-display text-xl" : "font-display text-xl text-stone"}>{stage.label}</p>
                <p className="text-sm text-ink-soft">{stage.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {order.status === "change" && order.proofNote ? (
        <p className="border border-line bg-cream px-4 py-3 text-sm">Change: {order.proofNote}</p>
      ) : null}

      <div className="mt-2 flex flex-wrap gap-3">
        <Link to="/proof/$orderId" params={{ orderId: order.id }} className="inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream">
          Open the proof
        </Link>
        <a
          className="inline-flex min-h-11 items-center border border-line px-4 text-sm"
          href={waLink(`Order ${order.id} — where is this?`)}
        >
          WhatsApp an update
        </a>
      </div>

      {next ? (
        <div className="mt-8 border border-dashed border-line p-4">
          <p className="text-sm text-ink-soft">
            There is no workshop connection on this preview. Step the order yourself to see what the buyer would be told next. It does not dispatch a courier.
          </p>
          <button
            type="button"
            className="mt-3 min-h-11 border border-ink px-4 text-sm"
            onClick={() => setStatus(order.id, next)}
          >
            Move to {ORDER_STAGES.find((stage) => stage.id === next)?.label}
          </button>
        </div>
      ) : null}
    </div>
  );
}
