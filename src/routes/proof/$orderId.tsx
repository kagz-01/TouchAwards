import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { BackLink, Button, Eyebrow } from "@/components/ui";
import { waLink } from "@/lib/brand";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { getCustomerOrder, saveProofDecision } from "@/lib/payments/functions";
import { useShop, useShopReady, type CartLine, type Order } from "@/lib/store";
import { formatDay, kes } from "@/lib/utils";

export const Route = createFileRoute("/proof/$orderId")({
  validateSearch: z.object({ reference: z.string().max(80).optional() }),
  component: ProofPage,
  head: () => ({
    meta: [
      { title: "Engraving proof · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function ProofPage() {
  const { products } = useCatalog();
  const { orderId } = Route.useParams();
  const { reference } = Route.useSearch();
  const ready = useShopReady();
  const localOrder = useShop((s) => s.orders.find((item) => item.id === orderId));
  const setStatus = useShop((s) => s.setStatus);
  const updateOrderLines = useShop((s) => s.updateOrderLines);
  const [remoteOrder, setRemoteOrder] = useState<Order | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!ready || !reference) return;
    let active = true;
    setLoadingRemote(true);
    void getCustomerOrder({ data: { orderId, reference } })
      .then((order) => {
        if (active) setRemoteOrder(order);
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

  if (!ready) return <p className="px-4 py-16 text-sm text-stone">Opening the proof…</p>;
  if (loadingRemote)
    return <p className="px-4 py-16 text-sm text-stone">Loading your saved proof…</p>;
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">We couldn’t open this order.</h1>
        {remoteError ? <p className="mt-3 text-sm text-stone">{remoteError}</p> : null}
        <Link to="/orders" className="mt-4 inline-block underline">
          Your orders
        </Link>
      </div>
    );
  }

  const currentOrder = order;
  const locked =
    currentOrder.paymentStatus !== "success" ||
    !["received", "proof", "change"].includes(currentOrder.status);

  function patchLine(id: string, patch: Partial<CartLine>) {
    const lines = currentOrder.lines.map((line) => (line.id === id ? { ...line, ...patch } : line));
    updateOrderLines(currentOrder.id, lines);
    setRemoteOrder((existing) => (existing ? { ...existing, lines } : existing));
  }

  async function submitDecision(action: "approve" | "request_change") {
    const paymentReference = currentOrder.paymentReference ?? reference;
    if (!paymentReference || currentOrder.paymentStatus !== "success") {
      toast.error("We can only save proof decisions for a verified paid order.");
      return;
    }
    if (action === "request_change" && !note.trim()) {
      toast.error("Say what to change, so the next proof is specific.");
      return;
    }
    setSaving(true);
    try {
      const result = await saveProofDecision({
        data: {
          orderId: currentOrder.id,
          reference: paymentReference,
          action,
          note: action === "request_change" ? note.trim() : "",
          lines: currentOrder.lines,
        },
      });
      setStatus(currentOrder.id, result.status, action === "request_change" ? note.trim() : "");
      setRemoteOrder((existing) =>
        existing
          ? {
              ...existing,
              status: result.status,
              proofNote: action === "request_change" ? note.trim() : "",
            }
          : existing,
      );
      toast.success(
        action === "approve"
          ? "Approved. The team can now engrave this wording."
          : "Change saved. Production stays stopped until you approve the proof.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Your proof decision could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <BackLink to="/orders" label="Back to orders" className="mb-4" preferHistory={false} />
      <nav aria-label="Order progress" className="mb-5 flex items-center gap-2 text-xs sm:gap-3">
        <span className="text-stone">1. Cart</span>
        <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
        <span className="text-stone">2. Checkout</span>
        <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
        <span aria-current="step" className="font-medium text-ink">
          3. Proof
        </span>
      </nav>
      <Eyebrow>Proof {order.id}</Eyebrow>
      <h1 className="mt-2 font-display text-4xl">
        {locked ? "This wording is locked." : "Read every name before you approve."}
      </h1>
      <p className="mt-3 text-sm text-ink-soft">
        Placed {formatDay(new Date(order.createdAt))} · {kes(order.total)} · {order.payDetail}.{" "}
        {order.contact.eventDate ? `Event ${order.contact.eventDate}.` : "No fixed event date."}{" "}
        Nothing is engraved until you approve.
      </p>
      {currentOrder.paymentStatus !== "success" ? (
        <p className="mt-4 border border-brass bg-cream px-4 py-3 text-sm">
          This older order does not have a verified online payment record. Its proof cannot be
          approved here; contact TouchAwards to confirm it.
        </p>
      ) : null}
      {remoteError ? (
        <p role="status" className="mt-4 border border-line bg-paper px-4 py-3 text-sm text-stone">
          Could not refresh the saved order: {remoteError}
        </p>
      ) : null}
      {order.status === "change" ? (
        <p className="mt-3 border border-brass bg-cream px-4 py-3 text-sm">
          Change requested{order.proofNote ? `: ${order.proofNote}` : ""}. Edit the lines, then
          approve when the wording is right.
        </p>
      ) : null}

      <ul className="mt-8 grid gap-8">
        {order.lines.map((line) => {
          const product = getProduct(line.slug, products);
          if (!product) return null;
          return (
            <li
              key={line.id}
              className="grid gap-4 border border-line bg-cream p-4 sm:grid-cols-[10rem_1fr]"
            >
              <AwardPreview
                product={product}
                engraving={line.engraving}
                name={line.names[0]}
                className="aspect-square sm:aspect-[4/5]"
              />
              <div>
                <p className="font-display text-xl">{product.name}</p>
                {line.names.length > 0 ? (
                  <ol className="mt-2 text-sm">
                    {line.names.map((name, index) => (
                      <li key={`${line.id}-${index}`}>
                        {index + 1}. {name}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-stone">
                    No separate name list. The lines below are the engraving.
                  </p>
                )}
                {locked ? (
                  <p className="mt-3 text-sm">{line.engraving.lines.filter(Boolean).join(" · ")}</p>
                ) : (
                  <div className="mt-3">
                    <EngraveFields
                      product={product}
                      value={line.engraving}
                      onChange={(engraving) => patchLine(line.id, { engraving })}
                    />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {locked ? (
        <div className="mt-8">
          <p className="text-sm text-ink-soft">
            Approved wording is what we cut. If we miss it, we remake the piece. Follow the order
            from the workshop steps.
          </p>
          <Link
            to="/orders/$orderId"
            params={{ orderId: order.id }}
            search={order.paymentReference ? { reference: order.paymentReference } : {}}
            className="mt-4 inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream"
          >
            Track this order
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          <label className="block text-sm text-ink-soft">
            What should change?
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 min-h-24 w-full border border-line bg-cream px-3 py-2 text-base"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="button" disabled={saving} onClick={() => void submitDecision("approve")}>
              {saving ? "Saving…" : "Approve proof"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={() => void submitDecision("request_change")}
            >
              Request a change
            </Button>
            <a
              className="inline-flex min-h-11 items-center px-2 text-sm underline"
              href={waLink(`Proof ${order.id}. Please call me about the wording.`)}
            >
              Ask on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
