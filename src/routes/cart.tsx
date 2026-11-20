import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { Button, Field, TextInput } from "@/components/ui";
import { waLink } from "@/lib/brand";
import { ADDONS, SIZES, getProduct, lineTotal, type PlaceId } from "@/lib/catalog";
import { priceCart } from "@/lib/pricing";
import { CODES, useShop, useShopReady, type CartLine } from "@/lib/store";
import { formatDay, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/cart")({
  component: CartPage,
  head: () => ({ meta: [{ title: "Cart · Touchline Awards" }] }),
});

function cartText(lines: CartLine[], code: string) {
  const priced = priceCart(lines, code);
  const body = lines
    .map((line) => {
      const product = getProduct(line.slug);
      const names = line.names.filter(Boolean);
      return [
        `${product?.name ?? line.slug} × ${Math.max(line.qty, names.length)}`,
        line.engraving.lines.filter(Boolean).join(" / "),
        names.length > 1 ? names.join(", ") : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
  return `Touchline Awards cart\n${body}\n\nTotal ${kes(priced.total)}${code ? `\nCode ${code}` : ""}`;
}

function CartPage() {
  const ready = useShopReady();
  const lines = useShop((s) => s.cart);
  const draft = useShop((s) => s.draft);
  const updateLine = useShop((s) => s.updateLine);
  const removeLine = useShop((s) => s.removeLine);
  const setDraft = useShop((s) => s.setDraft);
  const navigate = useNavigate();
  const priced = priceCart(lines, draft.code);
  const eta = readyDate(priced.slowest || 2, draft.place);
  const miss = draft.eventDate ? new Date(`${draft.eventDate}T12:00:00`) < eta : false;
  const rateKnown = CODES[draft.code.trim().toUpperCase()] != null;

  if (!ready) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-sm text-stone">Opening your cart…</p>;
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.3fr_0.7fr]">
      <div>
        <h1 className="font-display text-4xl">Cart</h1>
        {lines.length === 0 ? (
          <div className="mt-6">
            <p className="text-ink-soft">Nothing waiting for a proof.</p>
            <Link to="/shop" className="mt-4 inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream">
              Shop awards
            </Link>
          </div>
        ) : (
          <ul className="mt-6 grid gap-6">
            {lines.map((line) => (
              <CartRow key={line.id} line={line} onChange={updateLine} onRemove={removeLine} />
            ))}
          </ul>
        )}
      </div>
      <aside className="grid h-fit gap-4 border border-line bg-cream p-5 lg:sticky lg:top-24">
        <h2 className="font-display text-2xl">Before you pay</h2>
        <Field label="Event date" hint="Awards are for a room, on a day.">
          <TextInput
            type="date"
            value={draft.eventDate}
            onChange={(e) => setDraft({ eventDate: e.target.value })}
          />
        </Field>
        <Field label="Where it needs to be">
          <select
            value={draft.place}
            onChange={(e) => setDraft({ place: e.target.value as PlaceId })}
            className="min-h-11 w-full border border-line bg-paper px-3 text-base"
          >
            <option value="nairobi">Nairobi delivery</option>
            <option value="upcountry">Upcountry</option>
            <option value="pickup">Collect at Park Towers</option>
          </select>
        </Field>
        {draft.place === "upcountry" ? (
          <Field label="Town">
            <TextInput value={draft.town} onChange={(e) => setDraft({ town: e.target.value })} />
          </Field>
        ) : null}
        <p className="text-sm text-ink-soft">
          If you approve a proof today, the slowest piece can be with you by {formatDay(eta)}.
        </p>
        {miss ? (
          <p className="mt-2 text-sm text-brass-deep">
            That event is before this estimate. You can still continue, and checkout will ask you to acknowledge it.
          </p>
        ) : null}
        <Field label="Code" hint="EARLY10 or WELCOME5.">
          <TextInput
            value={draft.code}
            onChange={(e) => setDraft({ code: e.target.value.toUpperCase() })}
            placeholder="EARLY10"
          />
        </Field>
        {draft.code && !rateKnown ? <p className="text-sm text-brass-deep">That code is not active.</p> : null}
        <dl className="grid gap-1 text-sm">
          <div className="flex justify-between">
            <dt>Goods</dt>
            <dd className="tabular-nums">{kes(priced.sub)}</dd>
          </div>
          {priced.discount > 0 ? (
            <div className="flex justify-between">
              <dt>Reduction</dt>
              <dd className="tabular-nums">−{kes(priced.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{kes(priced.total)}</dd>
          </div>
          {priced.deposit ? (
            <div className="flex justify-between">
              <dt>Deposit now (50%)</dt>
              <dd className="tabular-nums">{kes(priced.dueNow)}</dd>
            </div>
          ) : null}
        </dl>
        <Button
          type="button"
          className="w-full"
          disabled={lines.length === 0}
          onClick={() => void navigate({ to: "/checkout" })}
        >
          Continue to checkout
        </Button>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <button
            type="button"
            className="min-h-11 underline"
            onClick={() => {
              void navigator.clipboard.writeText(cartText(lines, draft.code)).then(
                () => toast.success("Cart summary copied. Send it to whoever has to approve the spend."),
                () => toast.error("Could not copy. Use WhatsApp instead."),
              );
            }}
          >
            Copy summary
          </button>
          <a className="inline-flex min-h-11 items-center underline" href={waLink(cartText(lines, draft.code))}>
            WhatsApp this cart
          </a>
        </div>
      </aside>
    </div>
  );
}

function CartRow({
  line,
  onChange,
  onRemove,
}: {
  line: CartLine;
  onChange: (id: string, patch: Partial<CartLine>) => void;
  onRemove: (id: string) => void;
}) {
  const product = getProduct(line.slug);
  const [open, setOpen] = useState(false);
  const [namesText, setNamesText] = useState(line.names.join("\n"));
  if (!product) return null;
  const qty = Math.max(line.qty, line.names.filter(Boolean).length, 1);
  const size = SIZES.find((item) => item.id === line.sizeId);

  return (
    <li className="grid gap-4 border border-line bg-cream p-4 sm:grid-cols-[8rem_1fr]">
      <AwardPreview
        product={product}
        engraving={line.engraving}
        name={line.names[0]}
        className="aspect-[4/5] w-full"
      />
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link to="/shop/$slug" params={{ slug: product.slug }} className="font-display text-xl">
              {product.name}
            </Link>
            <p className="text-sm text-stone">
              {size ? `${size.label} · ` : ""}
              {line.engraving.lines.filter(Boolean).join(" · ") || "No wording yet"}
            </p>
          </div>
          <p className="tabular-nums">{kes(lineTotal(product, qty, line.sizeId, line.addons))}</p>
        </div>
        {line.names.length > 1 ? (
          <p className="mt-2 text-sm text-ink-soft">{line.names.length} names on this line. First: {line.names[0]}</p>
        ) : null}
        {line.addons.length > 0 ? (
          <p className="mt-1 text-xs text-stone">
            {line.addons.map((id) => ADDONS.find((addon) => addon.id === id)?.label).filter(Boolean).join(", ")}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="text-sm text-ink-soft">
            Qty
            <input
              type="number"
              min={1}
              value={line.qty}
              onChange={(e) => onChange(line.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
              className="ml-2 min-h-11 w-20 border border-line bg-paper px-2 text-base"
            />
          </label>
          <button type="button" className="min-h-11 text-sm underline" onClick={() => setOpen((v) => !v)}>
            {open ? "Close wording" : "Edit wording"}
          </button>
          <button type="button" className="min-h-11 text-sm text-stone underline" onClick={() => onRemove(line.id)}>
            Remove
          </button>
        </div>
        {open ? (
          <div className="mt-4 grid gap-3">
            <EngraveFields
              product={product}
              value={line.engraving}
              onChange={(engraving) => onChange(line.id, { engraving })}
            />
            <label className="block text-sm text-ink-soft">
              Names, one per line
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
                      lines: [names[0] ?? line.engraving.lines[0], line.engraving.lines[1], line.engraving.lines[2]],
                    },
                  });
                }}
                className="mt-1 min-h-28 w-full border border-line bg-paper px-3 py-2 text-base"
              />
            </label>
          </div>
        ) : null}
      </div>
    </li>
  );
}
