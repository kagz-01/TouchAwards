import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { BackLink, Button, Eyebrow } from "@/components/ui";
import { waLink } from "@/lib/brand";
import { getProduct } from "@/lib/catalog";
import { useShop, useShopReady, type CartLine } from "@/lib/store";
import { formatDay, kes } from "@/lib/utils";

export const Route = createFileRoute("/proof/$orderId")({
  component: ProofPage,
  head: () => ({
    meta: [
      { title: "Engraving proof · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function ProofPage() {
  const { orderId } = Route.useParams();
  const ready = useShopReady();
  const order = useShop((s) => s.orders.find((item) => item.id === orderId));
  const setStatus = useShop((s) => s.setStatus);
  const updateOrderLines = useShop((s) => s.updateOrderLines);
  const [note, setNote] = useState("");

  if (!ready) return <p className="px-4 py-16 text-sm text-stone">Opening the proof…</p>;
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">That order is not on this device.</h1>
        <Link to="/orders" className="mt-4 inline-block underline">
          Your orders
        </Link>
      </div>
    );
  }

  const currentOrder = order;
  const locked = !["received", "proof", "change"].includes(currentOrder.status);

  function patchLine(id: string, patch: Partial<CartLine>) {
    updateOrderLines(
      currentOrder.id,
      currentOrder.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    );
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
      {order.status === "change" ? (
        <p className="mt-3 border border-brass bg-cream px-4 py-3 text-sm">
          Change requested{order.proofNote ? `: ${order.proofNote}` : ""}. Edit the lines, then
          approve when the wording is right.
        </p>
      ) : null}

      <ul className="mt-8 grid gap-8">
        {order.lines.map((line) => {
          const product = getProduct(line.slug);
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
            <Button
              type="button"
              onClick={() => {
                setStatus(order.id, "approved");
                toast.success("Approved. We engrave this wording and no other.");
              }}
            >
              Approve proof
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (!note.trim()) {
                  toast.error("Say what to change, so the next proof is specific.");
                  return;
                }
                setStatus(order.id, "change", note.trim());
                toast.success("Change requested. Production stays stopped.");
              }}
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
