import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { BackLink, Button, Eyebrow, Field, TextArea, TextInput } from "@/components/ui";
import { ADDONS, SIZES, getProduct, lineTotal } from "@/lib/catalog";
import { effectiveQty, priceCart } from "@/lib/pricing";
import { useShop, useShopReady, type OrderContact } from "@/lib/store";
import { formatDay, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
  component: CheckoutPage,
  head: () => ({
    meta: [
      { title: "Checkout · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function CheckoutPage() {
  const ready = useShopReady();
  const lines = useShop((s) => s.cart);
  const draft = useShop((s) => s.draft);
  const placeOrder = useShop((s) => s.placeOrder);
  const navigate = useNavigate();
  const priced = priceCart(lines, draft.code);
  const eta = readyDate(priced.slowest || 2, draft.place);
  const miss = Boolean(draft.eventDate) && new Date(`${draft.eventDate}T12:00:00`) < eta;

  const [contact, setContact] = useState<OrderContact>({
    name: "",
    phone: "",
    email: "",
    company: "",
    kra: "",
    place: draft.place,
    town: draft.town,
    eventDate: draft.eventDate,
    note: "",
  });
  const [pay, setPay] = useState<"mpesa" | "card" | "invoice">("mpesa");
  const [mpesa, setMpesa] = useState("");
  const [last4, setLast4] = useState("");
  const [spell, setSpell] = useState(false);
  const [ack, setAck] = useState(false);
  const [noDate, setNoDate] = useState(false);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof OrderContact>(key: K, value: OrderContact[K]) {
    setContact((current) => ({ ...current, [key]: value }));
  }

  if (!ready) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-sm text-stone">Opening checkout…</p>;
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">The cart is empty.</h1>
        <Link to="/shop" className="mt-4 inline-block underline">
          Shop awards
        </Link>
      </div>
    );
  }

  const eventOk = noDate || Boolean(contact.eventDate);
  const missNow = Boolean(contact.eventDate) && new Date(`${contact.eventDate}T12:00:00`) < readyDate(priced.slowest || 2, contact.place);
  const deliveryLabel =
    contact.place === "pickup"
      ? "Collect at Park Towers"
      : contact.place === "upcountry"
        ? `Upcountry${contact.town.trim() ? ` · ${contact.town.trim()}` : ""}`
        : "Nairobi delivery";

  function submit() {
    if (!contact.name.trim() || contact.phone.trim().length < 9) {
      toast.error("Name and a phone number, so the proof can reach you.");
      return;
    }
    if (!eventOk) {
      toast.error("Add the event date, or say it is not fixed.");
      return;
    }
    if (!spell) {
      toast.error("Confirm you have re-read every name.");
      return;
    }
    if (missNow && !ack) {
      toast.error("The date is earlier than we can promise. Acknowledge that, or change the date.");
      return;
    }
    if (pay === "mpesa" && mpesa.replace(/\D/g, "").length < 9) {
      toast.error("The M-Pesa number needs at least 9 digits. Nothing is sent yet.");
      return;
    }
    if (pay === "card" && !/^\d{4}$/.test(last4)) {
      toast.error("Last four digits only. Do not type the full card number.");
      return;
    }
    if (pay === "invoice" && !contact.company.trim()) {
      toast.error("An invoice needs the organisation’s name.");
      return;
    }
    setBusy(true);
    const payDetail =
      pay === "mpesa"
        ? `M-Pesa number ${mpesa.trim()} — recorded only, no STK sent`
        : pay === "card"
          ? `Card ending ${last4} — recorded only, no charge`
          : `Invoice for ${contact.company.trim()}`;
    const id = placeOrder({
      lines,
      contact,
      pay,
      payDetail,
      total: priced.total,
      dueNow: priced.dueNow,
      status: "proof",
      proofNote: "",
      code: draft.code || undefined,
    });
    void navigate({ to: "/proof/$orderId", params: { orderId: id } });
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div>
        <BackLink to="/cart" label="Back to cart" className="mb-4" />
        <nav aria-label="Order progress" className="mb-5 flex items-center gap-2 text-xs sm:gap-3">
          <span className="text-stone">1. Cart</span>
          <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
          <span aria-current="step" className="font-medium text-ink">
            2. Checkout
          </span>
          <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
          <span className="text-stone">3. Proof</span>
        </nav>
        <Eyebrow>Checkout</Eyebrow>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">
          Review your details and place the order request.
        </h1>
        <p className="mt-4 max-w-xl border border-line bg-paper p-4 text-sm leading-relaxed text-ink-soft">
          No payment is taken on this page. Your selected payment method and contact details are
          included with the order request so our team can confirm the next step. We send a proof for
          your approval before production.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Field label="Your name">
            <TextInput value={contact.name} onChange={(e) => set("name", e.target.value)} required />
          </Field>
          <Field label="Phone">
            <TextInput inputMode="tel" value={contact.phone} onChange={(e) => set("phone", e.target.value)} required />
          </Field>
          <Field label="Email">
            <TextInput type="email" value={contact.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Organisation">
            <TextInput value={contact.company} onChange={(e) => set("company", e.target.value)} />
          </Field>
          <Field label="KRA PIN" hint="Optional. We do not invent a tax invoice number.">
            <TextInput value={contact.kra} onChange={(e) => set("kra", e.target.value.toUpperCase())} />
          </Field>
          <Field label="Event date">
            <TextInput
              type="date"
              value={contact.eventDate}
              disabled={noDate}
              onChange={(e) => set("eventDate", e.target.value)}
            />
          </Field>
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={noDate} onChange={(e) => setNoDate(e.target.checked)} />
          The date is not fixed. Deliver when it is ready.
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Delivery">
            <select
              value={contact.place}
              onChange={(e) => set("place", e.target.value as OrderContact["place"])}
              className="min-h-11 w-full border border-line bg-cream px-3 text-base"
            >
              <option value="nairobi">Nairobi</option>
              <option value="upcountry">Upcountry</option>
              <option value="pickup">Collect at Park Towers</option>
            </select>
          </Field>
          <Field label="Town">
            <TextInput value={contact.town} onChange={(e) => set("town", e.target.value)} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Note for the desk">
            <TextArea value={contact.note} onChange={(e) => set("note", e.target.value)} />
          </Field>
        </div>

        <fieldset className="mt-8">
          <legend className="font-display text-2xl">How you will pay</legend>
          <div className="mt-3 grid gap-2">
            {(
              [
                ["mpesa", "M-Pesa", "The number for the prompt, when the till is live."],
                ["card", "Card", "Last four digits only, so we can match you. No full number."],
                ["invoice", "Invoice", "For an organisation. Deposit may still be due before we engrave."],
              ] as const
            ).map(([id, label, note]) => (
              <button
                key={id}
                type="button"
                aria-pressed={pay === id}
                onClick={() => setPay(id)}
                className={
                  pay === id
                    ? "min-h-11 border border-ink bg-ink px-4 py-3 text-left text-cream"
                    : "min-h-11 border border-line bg-cream px-4 py-3 text-left"
                }
              >
                <span className="block text-sm font-medium">{label}</span>
                <span className={pay === id ? "block text-xs text-paper-deep" : "block text-xs text-stone"}>{note}</span>
              </button>
            ))}
          </div>
          {pay === "mpesa" ? (
            <Field label="M-Pesa number">
              <TextInput inputMode="tel" value={mpesa} onChange={(e) => setMpesa(e.target.value)} placeholder="07…" />
            </Field>
          ) : null}
          {pay === "card" ? (
            <Field label="Last four digits" hint="If you paste a full card number, only four digits will be kept.">
              <TextInput
                inputMode="numeric"
                autoComplete="off"
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(-4))}
                placeholder="1234"
              />
            </Field>
          ) : null}
        </fieldset>

        <div className="mt-6 grid gap-3 text-sm">
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={spell} onChange={(e) => setSpell(e.target.checked)} />
            <span>I have re-read every name and line. The proof I approve is what will be engraved.</span>
          </label>
          {missNow ? (
            <label className="flex items-start gap-2 text-brass-deep">
              <input type="checkbox" className="mt-1" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              <span>
                This event is before {formatDay(readyDate(priced.slowest || 2, contact.place))}. I understand the piece may miss the ceremony.
              </span>
            </label>
          ) : null}
        </div>
        <Button type="button" className="mt-6 w-full sm:w-auto" disabled={busy} onClick={submit}>
          Place order and open the proof
        </Button>
      </div>

      <aside className="h-fit border border-line bg-cream p-5">
        <h2 className="font-display text-2xl">Summary</h2>
        <ul className="mt-4 grid gap-3 text-sm">
          {lines.map((line) => {
            const product = getProduct(line.slug);
            if (!product) return null;
            const count = effectiveQty(line);
            const size = SIZES.find((item) => item.id === line.sizeId);
            const extras = line.addons
              .map((id) => ADDONS.find((addon) => addon.id === id)?.label)
              .filter(Boolean);
            return (
              <li key={line.id} className="border-b border-line pb-3 last:border-b-0">
                <div className="flex justify-between gap-3">
                  <span className="font-medium">
                    {product.name} × {count}
                    {size ? <span className="block text-xs font-normal text-stone">{size.label} size</span> : null}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {kes(lineTotal(product, count, line.sizeId, line.addons))}
                  </span>
                </div>
                {line.names.length > 0 ? (
                  <p className="mt-1 text-xs text-stone">
                    {line.names.length} names: {line.names.slice(0, 3).join(", ")}
                    {line.names.length > 3 ? ` + ${line.names.length - 3} more` : ""}
                  </p>
                ) : null}
                {line.engraving.lines.filter(Boolean).length > (line.names.length > 0 ? 1 : 0) ? (
                  <p className="mt-1 text-xs text-stone">
                    Engraving:{" "}
                    {line.engraving.lines
                      .filter((text, index) => Boolean(text) && !(index === 0 && line.names.length > 0))
                      .join(" · ")}
                  </p>
                ) : null}
                {extras.length > 0 ? (
                  <p className="mt-1 text-xs text-stone">Extras: {extras.join(", ")}</p>
                ) : null}
                {line.engraving.logo ? (
                  <p className="mt-1 text-xs text-stone">
                    Logo file stays in this browser; attach the original separately when requested.
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          Ready about {formatDay(eta)} if you approve today
          {miss ? " — your saved event date is sooner." : "."}
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          {deliveryLabel} · {contact.eventDate ? `Event ${formatDay(new Date(`${contact.eventDate}T12:00:00`))}` : "No fixed event date"}
        </p>
        <dl className="mt-4 grid gap-1 text-sm">
          <div className="flex justify-between"><dt>Goods</dt><dd className="tabular-nums">{kes(priced.sub)}</dd></div>
          {priced.discount > 0 ? (
            <div className="flex justify-between"><dt>Reduction</dt><dd className="tabular-nums">−{kes(priced.discount)}</dd></div>
          ) : null}
          <div className="flex justify-between text-base font-medium">
            <dt>Total</dt><dd className="tabular-nums">{kes(priced.total)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{priced.deposit ? "Deposit due before engraving" : "Due"}</dt>
            <dd className="tabular-nums">{kes(priced.dueNow)}</dd>
          </div>
        </dl>
        {priced.deposit ? (
          <p className="mt-3 text-xs text-stone">Orders from KSh 50,000: half now, the rest before dispatch.</p>
        ) : null}
      </aside>
    </div>
  );
}
