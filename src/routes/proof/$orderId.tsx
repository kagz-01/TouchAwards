import { createFileRoute, Link } from "@tanstack/react-router";
import { PenTool } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import LiveCustomizer from "@/components/LiveCustomizer";
import { CeremonialLifecycle } from "@/components/lifecycle";
import { AwardPreview } from "@/components/preview";
import { BackLink, Button, Eyebrow } from "@/components/ui";
import { waLink } from "@/lib/brand";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { getCustomerOrder, saveProofDecision } from "@/lib/payments/functions";
import {
  applyStudioDetailToEngraving,
  sanitizeLinesForServer,
  useShop,
  useShopReady,
  type CartLine,
  type Order,
} from "@/lib/store";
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
  const [studioLineId, setStudioLineId] = useState<string | null>(null);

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
          lines: sanitizeLinesForServer(currentOrder.lines),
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
    <div>
      <div className="surface-bar sticky top-[var(--site-header-height,56px)] z-30 border-b border-line/65 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
          <BackLink
            to="/orders"
            label="Orders"
            className="min-h-9 px-3 text-xs"
            preferHistory={false}
          />
          {locked ? (
            <Link
              to="/orders/$orderId"
              params={{ orderId: order.id }}
              search={order.paymentReference ? { reference: order.paymentReference } : {}}
              className="inline-flex min-h-9 items-center rounded-full bg-ink px-3.5 text-xs font-semibold text-cream no-underline"
            >
              Track order
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href="#proof-actions"
                className="surface-card inline-flex min-h-9 items-center rounded-full border border-line px-3 text-xs font-semibold text-ink no-underline hover:border-brass"
              >
                Request change
              </a>
              <Button
                type="button"
                className="brass-sheen min-h-9 rounded-full px-3.5 text-xs"
                disabled={saving}
                onClick={() => void submitDecision("approve")}
              >
                {saving ? "Saving…" : "Approve proof"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <CeremonialLifecycle
          activeStep={locked && currentOrder.paymentStatus === "success" ? 3 : 2}
          className="mb-6"
        />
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
          <p
            role="status"
            className="mt-4 border border-line bg-paper px-4 py-3 text-sm text-stone"
          >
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
                className="grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-[10rem_1fr]"
              >
                <div className="overflow-hidden rounded-xl border border-[#e5bf68]/25">
                  <AwardPreview
                    product={product}
                    engraving={line.engraving}
                    name={line.names[0]}
                    backdrop="obsidian"
                    className="aspect-square sm:aspect-4/5"
                  />
                </div>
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
                    <p className="mt-3 text-sm">
                      {line.engraving.customSummary ||
                        line.engraving.lines.filter(Boolean).join(" · ")}
                    </p>
                  ) : (
                    <div className="mt-4 grid gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper p-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] tracking-wider text-brass-deep uppercase">
                            {line.engraving.customizationPayload?.customization_type ??
                              "Award Wording"}
                          </p>
                          <p className="mt-0.5 truncate text-sm text-ink">
                            {line.engraving.customSummary ||
                              line.engraving.lines.filter(Boolean).join(" · ") ||
                              "No wording set yet"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStudioLineId(line.id)}
                          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-medium text-cream hover:bg-ink-soft"
                        >
                          <PenTool className="size-3.5" aria-hidden="true" />
                          Edit in Studio
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {locked ? (
          <div className="crystal-glass mt-8 rounded-2xl border p-5 sm:p-6">
            <p className="font-mono text-xs font-semibold tracking-wider text-emerald-800 uppercase">
              Approved &amp; In Workshop Queue
            </p>
            <p className="mt-1.5 text-sm text-ink-soft">
              Approved wording is what we cut. If we miss it, we remake the piece. Follow live
              production, QC photos, and rider dispatch on your order tracker.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/orders/$orderId"
                params={{ orderId: order.id }}
                search={order.paymentReference ? { reference: order.paymentReference } : {}}
                className="brass-sheen inline-flex min-h-11 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-cream no-underline"
              >
                Track Live Production &amp; Delivery →
              </Link>
              <Link
                to="/shop"
                className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium text-ink no-underline hover:border-brass"
              >
                Browse More Awards
              </Link>
            </div>
          </div>
        ) : (
          <div id="proof-actions" className="crystal-glass mt-8 grid gap-4 rounded-2xl border p-5">
            <div>
              <h2 className="font-display text-2xl">Ready to approve, or need a change?</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Approving sends this exact wording to our engraving workshop. Requesting a change
                keeps production paused.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                className="brass-sheen w-full rounded-xl sm:w-auto"
                disabled={saving}
                onClick={() => void submitDecision("approve")}
              >
                {saving ? "Saving…" : "Approve proof & start production"}
              </Button>
              <a
                className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium hover:border-brass"
                href={waLink(`Proof ${order.id}. Please call me about the wording.`)}
              >
                Ask on WhatsApp
              </a>
            </div>
            <details className="border-t border-line pt-3">
              <summary className="min-h-10 cursor-pointer content-center text-sm font-medium text-ink-soft hover:text-ink">
                Or request a wording change before approving
              </summary>
              <div className="mt-3 grid gap-3">
                <label className="block text-sm text-ink-soft">
                  What should change?
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Describe the correction or spelling change needed"
                    className="mt-1 min-h-24 w-full rounded-xl border border-line bg-paper px-3 py-2 text-base"
                  />
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-fit rounded-xl"
                  disabled={saving}
                  onClick={() => void submitDecision("request_change")}
                >
                  Save change request
                </Button>
              </div>
            </details>
          </div>
        )}

        {(() => {
          if (!studioLineId) return null;
          const targetLine = currentOrder.lines.find((l) => l.id === studioLineId);
          const targetProduct = targetLine ? getProduct(targetLine.slug, products) : null;
          if (!targetLine || !targetProduct) return null;
          return (
            <LiveCustomizer
              baseImage={targetProduct.image}
              productName={targetProduct.name}
              materialType={targetProduct.material}
              initialLines={targetLine.engraving.lines}
              initialMethod={targetLine.engraving.brandingMethod}
              initialBulkNames={targetLine.names}
              onSaved={(detail) => {
                patchLine(targetLine.id, {
                  names:
                    detail.fulfillmentPayload.bulk_names.length > 0 &&
                    detail.fulfillmentPayload.bulk_names.length <= targetLine.qty
                      ? detail.fulfillmentPayload.bulk_names
                      : targetLine.names,
                  engraving: applyStudioDetailToEngraving(targetLine.engraving, detail),
                });
                toast.success("Updated proof wording from Studio.");
              }}
              onClose={() => setStudioLineId(null)}
            />
          );
        })()}
      </div>
    </div>
  );
}
