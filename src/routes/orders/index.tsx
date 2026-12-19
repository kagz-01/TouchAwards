import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileCheck2, Loader2, Package, Search } from "lucide-react";
import { useState } from "react";
import { BackLink } from "@/components/ui";
import { getCustomerOrder } from "@/lib/payments/functions";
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
  const navigate = useNavigate();
  const orders = useShop((s) => s.orders);
  const quotes = useShop((s) => s.quotes);
  const savePaidOrder = useShop((s) => s.savePaidOrder);

  const [lookupOrderId, setLookupOrderId] = useState("");
  const [lookupRef, setLookupRef] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState("");

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const oid = lookupOrderId.trim();
    const ref = lookupRef.trim();
    if (!oid || !ref) {
      setLookupError("Enter both your Order ID and Paystack Reference (TA-...).");
      return;
    }
    setLookupBusy(true);
    setLookupError("");
    try {
      const found = await getCustomerOrder({ data: { orderId: oid, reference: ref } });
      savePaidOrder(found);
      void navigate({
        to: "/orders/$orderId",
        params: { orderId: found.id },
        search: { reference: ref },
      });
    } catch (err) {
      setLookupError(
        err instanceof Error
          ? err.message
          : "No matching order found. Double-check your Order ID and TA-... reference.",
      );
    } finally {
      setLookupBusy(false);
    }
  }

  if (!ready)
    return <p className="px-4 py-16 text-sm text-stone">Opening orders on this device…</p>;

  return (
    <div>
      <section className="hero-obsidian-stage border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-4xl">
          <div className="mb-4">
            <BackLink
              to="/shop"
              label="Back to shop"
              className="border-white/25 bg-white/10 text-[#fff8eb] hover:border-[#e5bf68]"
            />
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/5 px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
            <Package className="size-3.5" aria-hidden="true" />
            <span>Orders &amp; quotes on this browser</span>
          </div>
          <h1 className="mt-3 font-display text-3xl text-[#fff8eb] sm:text-5xl">
            Track awards &amp; proof status
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80">
            There is no account password required. Paid orders and quotes stay saved on this device
            for quick proof approval and dispatch tracking.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <form
          onSubmit={handleLookup}
          className="mb-8 rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brass-deep">
            <Search className="size-3.5" aria-hidden="true" />
            Find an order from any device
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            Ordered on another phone or computer? Enter your Order ID and Paystack reference (from
            your receipt) to open your proof &amp; live tracker.
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
            <input
              type="text"
              value={lookupOrderId}
              onChange={(e) => setLookupOrderId(e.target.value)}
              placeholder="Order ID (UUID)"
              className="h-11 rounded-xl border border-line bg-paper px-3 text-xs text-ink focus:border-brass focus:outline-none"
            />
            <input
              type="text"
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              placeholder="Paystack Ref (TA-...)"
              className="h-11 rounded-xl border border-line bg-paper px-3 text-xs text-ink focus:border-brass focus:outline-none"
            />
            <button
              type="submit"
              disabled={lookupBusy}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-ink px-5 text-xs font-bold text-cream hover:bg-ink-soft disabled:opacity-50"
            >
              {lookupBusy ? <Loader2 className="size-3.5 animate-spin" /> : null}
              Track Order
            </button>
          </div>
          {lookupError ? (
            <p role="alert" className="mt-2 text-xs font-medium text-red-700">
              {lookupError}
            </p>
          ) : null}
        </form>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-line bg-cream p-8 shadow-(--shadow-border)">
            <p className="text-sm text-ink-soft">No orders saved on this browser yet.</p>
            <Link
              to="/shop"
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-cream"
            >
              Find an award
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3">
            {orders.map((order) => {
              const stage = ORDER_STAGES.find((item) => item.id === order.status);
              const stageLabel =
                stage?.label ?? (order.status === "change" ? "Change requested" : order.status);
              return (
                <li
                  key={order.id}
                  className="spotlight-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xl">{order.id}</p>
                      <span className="rounded-full border border-brass/50 bg-paper px-2.5 py-0.5 font-mono text-xs font-medium text-brass-deep">
                        {stageLabel}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-stone tabular-nums">
                      {formatDay(new Date(order.createdAt))} · {kes(order.total)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-sm">
                    <Link
                      to="/proof/$orderId"
                      params={{ orderId: order.id }}
                      search={order.paymentReference ? { reference: order.paymentReference } : {}}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-paper px-4 font-medium text-ink transition-colors hover:border-brass"
                    >
                      <FileCheck2 className="size-4 text-brass-deep" aria-hidden="true" />
                      Proof
                    </Link>
                    <Link
                      to="/orders/$orderId"
                      params={{ orderId: order.id }}
                      search={order.paymentReference ? { reference: order.paymentReference } : {}}
                      className="brass-sheen inline-flex min-h-11 items-center rounded-xl bg-ink px-4 font-medium text-cream transition-colors hover:bg-ink-soft"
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
                  className="spotlight-card rounded-2xl border border-line bg-cream p-4 text-sm whitespace-pre-wrap shadow-(--shadow-border)"
                >
                  <p className="font-mono text-xs font-semibold text-brass-deep">{quote.id}</p>
                  <p className="mt-1 text-ink-soft">{quote.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
