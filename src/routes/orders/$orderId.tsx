import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { CeremonialLifecycle } from "@/components/lifecycle";
import { BackLink } from "@/components/ui";
import { waLink } from "@/lib/brand";
import { getCustomerOrder } from "@/lib/payments/functions";
import { ORDER_STAGES, useShop, useShopReady, type Order, type OrderStatus } from "@/lib/store";
import { formatDay, kes } from "@/lib/utils";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  approved: "production",
  production: "check",
  check: "out",
  out: "delivered",
};

export const Route = createFileRoute("/orders/$orderId")({
  validateSearch: z.object({ reference: z.string().max(80).optional() }),
  component: OrderPage,
  head: () => ({
    meta: [{ title: "Order · TouchAwards" }, { name: "robots", content: "noindex,nofollow" }],
  }),
});

function OrderPage() {
  const { orderId } = Route.useParams();
  const { reference } = Route.useSearch();
  const ready = useShopReady();
  const localOrder = useShop((s) => s.orders.find((item) => item.id === orderId));
  const setStatus = useShop((s) => s.setStatus);
  const [remoteOrder, setRemoteOrder] = useState<Order | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState("");

  useEffect(() => {
    if (!ready || !reference) return;
    let active = true;
    setLoadingRemote(true);
    void getCustomerOrder({ data: { orderId, reference } })
      .then((loaded) => {
        if (active) setRemoteOrder(loaded);
      })
      .catch((error: unknown) => {
        if (active) {
          setRemoteError(
            error instanceof Error ? error.message : "This order could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingRemote(false);
      });
    return () => {
      active = false;
    };
  }, [ready, orderId, reference]);

  const order = remoteOrder ?? localOrder;

  if (!ready) return <p className="px-4 py-16 text-sm text-stone">Opening the order…</p>;
  if (loadingRemote)
    return <p className="px-4 py-16 text-sm text-stone">Loading your saved order…</p>;
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">We couldn’t open this order.</h1>
        {remoteError ? <p className="mt-3 text-sm text-stone">{remoteError}</p> : null}
        <Link to="/orders" className="mt-4 inline-block underline">
          All orders
        </Link>
      </div>
    );
  }

  const current = order.status === "change" ? "proof" : order.status;
  const index = ORDER_STAGES.findIndex((stage) => stage.id === current);
  const next = NEXT[order.status];
  const lifecycleStep: 1 | 2 | 3 =
    order.paymentStatus && order.paymentStatus !== "success"
      ? 1
      : ["received", "proof", "change"].includes(order.status)
        ? 2
        : 3;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <BackLink to="/orders" label="Back to orders" className="mb-4" />
      <CeremonialLifecycle activeStep={lifecycleStep} className="mb-6" />
      <div className="hero-obsidian-stage rounded-2xl border border-[#e5bf68]/25 p-5 text-[#fff8eb] shadow-[0_18px_42px_rgb(20_8_10/22%)] sm:p-6">
        <p className="font-mono text-xs tracking-widest text-[#f2d58e] uppercase">{order.id}</p>
        <h1 className="mt-2 font-display text-3xl text-[#fff8eb] sm:text-4xl">
          {order.status === "change" ? "Waiting on a wording change" : ORDER_STAGES[index]?.label}
        </h1>
        <p className="mt-3 text-sm text-[#fff8eb]/82">
          {order.contact.name}
          {order.contact.company ? `, ${order.contact.company}` : ""} · {kes(order.total)}
          {order.dueNow !== order.total ? ` · deposit ${kes(order.dueNow)}` : ""} ·{" "}
          {formatDay(new Date(order.createdAt))}
        </p>
        <p className="mt-1 font-mono text-xs text-[#f2d58e]/85">{order.payDetail}</p>
      </div>
      {order.paymentStatus && order.paymentStatus !== "success" ? (
        <p className="mt-3 border border-brass bg-cream px-4 py-3 text-sm">
          Payment is {order.paymentStatus}. Production will not start until payment is confirmed.
        </p>
      ) : null}
      {remoteError ? (
        <p role="status" className="mt-3 border border-line bg-cream px-4 py-3 text-sm text-stone">
          Could not refresh this order from the server: {remoteError}
        </p>
      ) : null}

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
                {stageIndex < ORDER_STAGES.length - 1 ? (
                  <span className="w-px flex-1 bg-line" />
                ) : null}
              </div>
              <div className="pb-6">
                <p
                  className={
                    state === "now" ? "font-display text-xl" : "font-display text-xl text-stone"
                  }
                >
                  {stage.label}
                </p>
                <p className="text-sm text-ink-soft">{stage.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {order.status === "change" && order.proofNote ? (
        <p className="border border-line bg-cream px-4 py-3 text-sm">Change: {order.proofNote}</p>
      ) : null}

      {order.preDispatchPhotoUrl ? (
        <section
          aria-label="Workshop pre-dispatch photo"
          className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-brass/40 bg-cream p-4 shadow-(--shadow-border)"
        >
          <a
            href={order.preDispatchPhotoUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 overflow-hidden rounded-xl border border-line bg-white"
          >
            <img
              src={order.preDispatchPhotoUrl}
              alt={`Finished award QC photo for order ${order.id}`}
              className="size-24 object-cover"
            />
          </a>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
              Workshop QC Photo
            </p>
            <p className="mt-1 text-sm font-medium text-ink">
              Photographed after engraving &amp; presentation packing.
            </p>
            <a
              href={order.preDispatchPhotoUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-xs font-semibold text-ink underline underline-offset-4"
            >
              Open full photo →
            </a>
          </div>
        </section>
      ) : null}

      <div className="mt-2 flex flex-wrap gap-3">
        <Link
          to="/proof/$orderId"
          params={{ orderId: order.id }}
          search={order.paymentReference ? { reference: order.paymentReference } : {}}
          className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-cream"
        >
          Open the proof
        </Link>
        <a
          className="inline-flex min-h-11 items-center rounded-xl border border-line bg-cream px-4 text-sm font-medium hover:border-brass"
          href={waLink(`Order ${order.id} — where is this?`)}
        >
          WhatsApp an update
        </a>
      </div>

      {next && order.paymentStatus !== "success" ? (
        <div className="mt-8 border border-dashed border-line p-4">
          <p className="text-sm text-ink-soft">
            There is no workshop connection on this preview. Step the order yourself to see what the
            buyer would be told next. It does not dispatch a courier.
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
