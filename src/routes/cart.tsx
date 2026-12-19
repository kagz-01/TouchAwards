import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Copy,
  Mail,
  Minus,
  PenTool,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
  MessageCircle,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import LiveCustomizer from "@/components/LiveCustomizer";
import { AwardPreview } from "@/components/preview";
import { BackLink, Button, Field, TextInput } from "@/components/ui";
import { getBrandingMethod } from "@/lib/branding";
import { BRAND, waLink } from "@/lib/brand";
import { ADDONS, SIZES, getProduct, lineTotal, type PlaceId, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { priceCart } from "@/lib/pricing";
import {
  CODES,
  applyStudioDetailToEngraving,
  useShop,
  useShopReady,
  type CartLine,
} from "@/lib/store";
import { formatDay, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/cart")({
  component: CartPage,
  head: () => ({
    meta: [{ title: "Cart · TouchAwards" }, { name: "robots", content: "noindex,nofollow" }],
  }),
});

function cartText(lines: CartLine[], code: string, products: Product[]) {
  const priced = priceCart(lines, code, products);
  const body = lines
    .map((line) => {
      const product = getProduct(line.slug, products);
      const names = line.names.filter(Boolean);
      const brandingMethod = product
        ? getBrandingMethod(product, line.engraving.brandingMethod)
        : undefined;
      return [
        `${product?.name ?? line.slug} × ${Math.max(line.qty, names.length)}`,
        line.engraving.lines
          .filter((text, index) => Boolean(text) && !(index === 0 && names.length > 0))
          .join(" / "),
        `Lettering: ${letteringLabel(line.engraving.font)}`,
        brandingMethod ? `Marking method: ${brandingMethod.label}` : "",
        line.engraving.logo
          ? "Please attach the original logo file separately; it is not included in this message."
          : "",
        names.length > 0 ? `Names: ${names.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
  return `TouchAwards cart\n${body}\n\nTotal ${kes(priced.total)}${code ? `\nCode ${code}` : ""}`;
}

function letteringLabel(font: CartLine["engraving"]["font"]) {
  if (font === "modern") return "Modern";
  if (font === "caps") return "Capitals";
  return "Classic";
}

function CartPage() {
  const { products } = useCatalog();
  const ready = useShopReady();
  const lines = useShop((s) => s.cart);
  const draft = useShop((s) => s.draft);
  const updateLine = useShop((s) => s.updateLine);
  const removeLine = useShop((s) => s.removeLine);
  const restoreLine = useShop((s) => s.restoreLine);
  const setDraft = useShop((s) => s.setDraft);
  const navigate = useNavigate();
  const priced = priceCart(lines, draft.code, products);
  const summary = cartText(lines, draft.code, products);
  const emailHref = `mailto:${BRAND.email}?subject=${encodeURIComponent(
    "TouchAwards custom award request",
  )}&body=${encodeURIComponent(summary)}`;
  const eta = readyDate(priced.slowest || 2, draft.place);
  const rateKnown = CODES[draft.code.trim().toUpperCase()] != null;

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-sm text-stone">Opening your cart…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:py-10 lg:pb-10">
      <BackLink to="/shop" label="Back to shop" className="mb-4" />
      <nav aria-label="Order progress" className="mb-7 flex items-center gap-2 text-xs sm:gap-3">
        <span aria-current="step" className="font-medium text-ink">
          1. Cart
        </span>
        <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
        <span className="text-stone">2. Checkout</span>
        <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
        <span className="text-stone">3. Proof</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_22rem] lg:items-start">
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#e5bf68]/25 bg-[#1b0d0f] px-5 py-5 text-[#fff8eb] shadow-[0_14px_32px_rgb(20_8_10/20%)]">
            <div>
              <p className="font-mono text-xs font-medium tracking-[0.18em] text-[#f2d58e] uppercase">
                Proof-before-cut selection
              </p>
              <h1 className="mt-1 font-display text-3xl text-[#fff8eb] sm:text-4xl">
                Review your cart
              </h1>
            </div>
            {lines.length > 0 ? (
              <p className="rounded-full border border-[#e5bf68]/35 bg-white/6 px-3 py-1 font-mono text-xs text-[#f2d58e]">
                {lines.length} {lines.length === 1 ? "line" : "lines"}
              </p>
            ) : null}
          </div>

          {lines.length === 0 ? (
            <div className="grid min-h-80 place-items-center rounded-2xl border border-line/70 bg-cream px-6 text-center shadow-(--shadow-border)">
              <div className="max-w-sm">
                <div className="mx-auto grid size-14 place-items-center rounded-full border border-line bg-paper text-ink">
                  <ShieldCheck className="size-6" />
                </div>
                <h2 className="mt-4 font-display text-2xl">Nothing is waiting for a proof.</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Browse the catalogue, add a piece, then review names and wording here.
                </p>
                <Link
                  to="/shop"
                  className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-ink px-5 text-sm text-cream"
                >
                  Shop awards
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-4">
              {lines.map((line) => (
                <CartRow
                  key={line.id}
                  line={line}
                  products={products}
                  onChange={updateLine}
                  onRemove={(id) => {
                    removeLine(id);
                    toast("Item removed", {
                      action: {
                        label: "Undo",
                        onClick: () => restoreLine(line),
                      },
                    });
                  }}
                />
              ))}
            </ul>
          )}
        </section>

        {lines.length > 0 ? (
          <aside className="h-fit rounded-2xl border border-line/70 bg-cream p-5 shadow-(--shadow-border) lg:sticky lg:top-24">
            <h2 className="font-display text-2xl">Order summary</h2>

            <div className="mt-5 grid gap-4 border-b border-line pb-5">
              <Field label="Delivery">
                <select
                  value={draft.place}
                  onChange={(e) => setDraft({ place: e.target.value as PlaceId })}
                  className="min-h-11 w-full rounded-lg border border-line bg-cream px-3 text-base"
                >
                  <option value="nairobi">Nairobi delivery</option>
                  <option value="upcountry">Upcountry</option>
                  <option value="pickup">Collect at Park Towers</option>
                </select>
              </Field>
              {draft.place === "upcountry" ? (
                <Field label="Town">
                  <TextInput
                    value={draft.town}
                    onChange={(e) => setDraft({ town: e.target.value })}
                  />
                </Field>
              ) : null}
            </div>

            <div className="mt-5 rounded-xl bg-paper px-4 py-3">
              <div className="flex gap-3">
                <Truck className="mt-0.5 size-4 shrink-0 text-brass-deep" />
                <div>
                  <p className="text-xs font-medium text-ink">Estimated dispatch</p>
                  <p className="mt-1 text-sm text-ink-soft">{formatDay(eta)}</p>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label className="block text-sm">
                <span className="mb-1.5 block text-xs font-medium tracking-widest text-stone uppercase">
                  Discount code
                </span>
                <div className="flex gap-2">
                  <TextInput
                    value={draft.code}
                    onChange={(e) => setDraft({ code: e.target.value.toUpperCase() })}
                    placeholder="EARLY10"
                    className="min-w-0"
                  />
                  {draft.code ? (
                    <button
                      type="button"
                      onClick={() => setDraft({ code: "" })}
                      className="size-11 shrink-0 rounded-lg border border-line"
                      aria-label="Clear discount code"
                    >
                      <X className="mx-auto size-4" />
                    </button>
                  ) : null}
                </div>
              </label>
              {draft.code && !rateKnown ? (
                <p className="mt-2 text-xs text-brass-deep">That code is not active.</p>
              ) : null}
            </div>

            <dl className="mt-5 grid gap-2 text-sm">
              <div className="flex justify-between text-ink-soft">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{kes(priced.sub)}</dd>
              </div>
              {priced.discount > 0 ? (
                <div className="flex justify-between text-brass-deep">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">−{kes(priced.discount)}</dd>
                </div>
              ) : null}
              <div className="mt-2 flex items-end justify-between border-t border-line pt-4">
                <dt className="font-medium">Estimated total</dt>
                <dd className="font-display text-2xl tabular-nums">{kes(priced.total)}</dd>
              </div>
              {priced.deposit ? (
                <div className="flex justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-900">
                  <dt>50% Deposit eligible (Pay now)</dt>
                  <dd className="font-bold tabular-nums">{kes(priced.dueNow)}</dd>
                </div>
              ) : priced.total > 0 ? (
                <p className="rounded-lg border border-line/70 bg-paper px-3 py-2 text-[11px] text-ink-soft">
                  Add {kes(50_000 - priced.total)} more to unlock the{" "}
                  <strong className="text-ink">50% production deposit</strong> option.
                </p>
              ) : null}
            </dl>

            <Button
              type="button"
              className="brass-sheen mt-5 w-full rounded-xl"
              onClick={() => void navigate({ to: "/checkout" })}
            >
              Continue to checkout
            </Button>

            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 text-xs font-medium tracking-wide text-stone uppercase">
                Need committee approval first?
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line text-xs hover:border-brass"
                  onClick={() => {
                    void navigator.clipboard.writeText(summary).then(
                      () => toast.success("Cart summary copied."),
                      () => toast.error("Could not copy the summary."),
                    );
                  }}
                >
                  <Copy className="size-3.5" />
                  Copy
                </button>
                <a
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line text-xs hover:border-brass"
                  href={waLink(cartText(lines, draft.code, products))}
                >
                  <MessageCircle className="size-3.5" />
                  WhatsApp
                </a>
                <a
                  className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line text-xs hover:border-brass sm:col-span-1"
                  href={emailHref}
                >
                  <Mail className="size-3.5" />
                  Email
                </a>
              </div>
              <p className="mt-2 text-xs text-stone">
                Opens a message draft; attach your original logo file separately. Your cart stays
                saved in this browser.
              </p>
            </div>
          </aside>
        ) : null}
      </div>

      {lines.length > 0 ? (
        <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-40 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="mx-auto flex max-w-md items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs text-stone">Ready {formatDay(eta)}</p>
              <p className="font-display text-xl tabular-nums">{kes(priced.total)}</p>
            </div>
            <Button
              type="button"
              className="brass-sheen min-h-12 min-w-40 rounded-xl"
              onClick={() => void navigate({ to: "/checkout" })}
            >
              Checkout
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CartRow({
  line,
  products,
  onChange,
  onRemove,
}: {
  line: CartLine;
  products: Product[];
  onChange: (id: string, patch: Partial<CartLine>) => void;
  onRemove: (id: string) => void;
}) {
  const product = getProduct(line.slug, products);
  const [open, setOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [namesText, setNamesText] = useState(line.names.join("\n"));
  if (!product) return null;
  const qty = Math.max(line.qty, line.names.filter(Boolean).length, 1);
  const size = SIZES.find((item) => item.id === line.sizeId);
  const brandingMethod = getBrandingMethod(product, line.engraving.brandingMethod);

  return (
    <li className="spotlight-card rounded-2xl border border-line/70 bg-cream p-3 shadow-(--shadow-border) sm:p-4">
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <div className="relative overflow-hidden rounded-xl border border-[#e5bf68]/25">
          <AwardPreview
            product={product}
            engraving={line.engraving}
            name={line.names[0]}
            backdrop="obsidian"
            className="aspect-square w-full"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                to="/shop/$slug"
                params={{ slug: product.slug }}
                className="block font-display text-xl leading-tight hover:text-brass-deep"
              >
                {product.name}
              </Link>
              <p className="mt-1 text-xs text-stone sm:text-sm">
                {size ? `${size.label} · ` : ""}
                {line.engraving.customSummary ||
                  line.engraving.lines.filter(Boolean).join(" · ") ||
                  "No wording yet"}
              </p>
              <p className="mt-1 text-xs text-stone">
                {line.engraving.customizationPayload?.customization_type
                  ? `Finish: ${line.engraving.customizationPayload.customization_type}`
                  : `Lettering: ${letteringLabel(line.engraving.font)} · Marking method: ${brandingMethod?.label ?? "confirm with the team"}`}
              </p>
              {line.engraving.customPreviewUrl ? (
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-brass/50 bg-paper px-2.5 py-0.5 font-mono text-[10px] font-semibold text-brass-deep uppercase">
                  Live Studio Proof Attached
                </span>
              ) : null}
            </div>
            <p className="shrink-0 font-display text-lg tabular-nums sm:text-xl">
              {kes(lineTotal(product, qty, line.sizeId, line.addons))}
            </p>
          </div>
          {!line.engraving.lines[0].trim() && line.names.length === 0 ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brass/40 bg-paper px-3 py-2 text-xs">
              <span className="text-brass-deep">
                No recipient name added yet — add wording now or on your proof.
              </span>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="font-medium text-ink underline underline-offset-2"
              >
                Add wording
              </button>
            </div>
          ) : null}
          {line.names.length > 1 ? (
            <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-xs text-ink-soft">
              {line.names.length} names · First name:{" "}
              <span className="font-medium text-ink">{line.names[0]}</span>
            </p>
          ) : null}
          {line.addons.length > 0 ? (
            <p className="mt-1 text-xs text-stone">
              {line.addons
                .map((id) => ADDONS.find((addon) => addon.id === id)?.label)
                .filter(Boolean)
                .join(", ")}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div
              className="flex min-h-11 items-center rounded-lg border border-line bg-cream"
              aria-label="Quantity"
            >
              <button
                type="button"
                className="grid size-11 place-items-center"
                disabled={qty <= Math.max(line.names.length, 1)}
                onClick={() =>
                  onChange(line.id, { qty: Math.max(Math.max(line.names.length, 1), qty - 1) })
                }
                aria-label="Decrease quantity"
              >
                <Minus className="size-4" />
              </button>
              <span className="min-w-8 text-center text-sm tabular-nums">{qty}</span>
              <button
                type="button"
                className="grid size-11 place-items-center"
                onClick={() => onChange(line.id, { qty: qty + 1 })}
                aria-label="Increase quantity"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-brass/50 bg-paper px-3 text-xs font-medium text-ink hover:border-brass sm:text-sm"
              onClick={() => setStudioOpen(true)}
            >
              <PenTool className="size-3.5 text-brass-deep" aria-hidden="true" />
              {line.engraving.customPreviewUrl ? "Edit in Studio" : "Open Studio"}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg border border-line px-3 text-xs sm:text-sm"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
            >
              {open ? "Hide roster" : "Names list"}
            </button>
            <button
              type="button"
              className="ml-auto grid size-11 place-items-center rounded-lg text-stone hover:bg-paper hover:text-ink"
              onClick={() => onRemove(line.id)}
              aria-label={`Remove ${product.name}`}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      </div>
      {open ? (
        <div className="mt-4 grid gap-3 rounded-xl border-t border-line bg-paper px-3 py-4 sm:px-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink-soft">Recipient names, one per line</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close names list"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-ink-soft hover:border-brass hover:text-ink"
            >
              <X className="size-3.5" aria-hidden="true" />
              Done
            </button>
          </div>
          <label className="block text-sm text-ink-soft">
            <span className="sr-only">Recipient names, one per line</span>
            <textarea
              value={namesText}
              onChange={(e) => {
                const text = e.target.value;
                setNamesText(text);
                const names = text
                  .split(/\n/)
                  .map((row) => row.split(",")[0]?.trim() ?? "")
                  .filter(Boolean);
                onChange(line.id, {
                  names,
                  qty: Math.max(line.qty, names.length, 1),
                  engraving: {
                    ...line.engraving,
                    lines: [
                      names[0] ?? line.engraving.lines[0],
                      line.engraving.lines[1],
                      line.engraving.lines[2],
                    ],
                  },
                });
              }}
              className="mt-1 min-h-28 w-full rounded-xl border border-line bg-cream px-3 py-2 text-base"
            />
          </label>
        </div>
      ) : null}
      {studioOpen ? (
        <LiveCustomizer
          baseImage={product.image}
          productName={product.name}
          materialType={product.material}
          initialLines={line.engraving.lines}
          initialMethod={line.engraving.brandingMethod}
          initialBulkNames={line.names}
          onSaved={(detail) => {
            const nextNames = detail.fulfillmentPayload.bulk_names;
            if (nextNames.length > 0) setNamesText(nextNames.join("\n"));
            onChange(line.id, {
              qty: nextNames.length > 0 ? nextNames.length : Math.max(line.qty, detail.quantity),
              names: nextNames.length > 0 ? nextNames : line.names,
              engraving: applyStudioDetailToEngraving(line.engraving, detail),
            });
            toast.success(`Updated Studio design for ${product.name}.`);
          }}
          onClose={() => setStudioOpen(false)}
        />
      ) : null}
    </li>
  );
}
