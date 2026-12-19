import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ChevronDown, Lock, MessageCircle, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BackLink, Button, Eyebrow, Field, TextArea, TextInput } from "@/components/ui";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { BRAND, waLink } from "@/lib/brand";
import { ADDONS, SIZES, getProduct, lineTotal } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { getCheckoutDeliverySlots } from "@/lib/delivery/functions";
import { effectiveQty, priceCart, priceCheckoutTotals } from "@/lib/pricing";
import { startCheckout } from "@/lib/payments/functions";
import { sanitizeLinesForServer, useShop, useShopReady, type OrderContact } from "@/lib/store";
import { trackTelemetryEvent } from "@/lib/telemetry";
import { daysUntilDate, formatDay, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
  component: CheckoutPage,
  head: () => ({
    meta: [{ title: "Checkout · TouchAwards" }, { name: "robots", content: "noindex,nofollow" }],
  }),
});

function CheckoutPage() {
  const { products } = useCatalog();
  const currentUser = useCurrentUser();
  const ready = useShopReady();
  const lines = useShop((s) => s.cart);
  const draft = useShop((s) => s.draft);
  const priced = priceCart(lines, draft.code, products);

  const [contact, setContact] = useState<OrderContact>({
    name: "",
    phone: "",
    email: "",
    company: "",
    kra: "",
    place: draft.place,
    town: draft.town,
    eventDate: "",
    note: "",
  });
  const [showCorpFields, setShowCorpFields] = useState(false);

  // Auto-fill from saved local contact and signed-in user for frictionless repeat checkout
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("ta-saved-contact");
      if (raw) {
        const saved = JSON.parse(raw) as Partial<OrderContact>;
        setContact((prev) => ({
          ...prev,
          name: prev.name || saved.name || "",
          phone: prev.phone || saved.phone || "",
          email: prev.email || saved.email || "",
          company: prev.company || saved.company || "",
          kra: prev.kra || saved.kra || "",
        }));
        if (saved.company || saved.kra) {
          setShowCorpFields(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.isDevFallback) return;
    setContact((prev) => ({
      ...prev,
      name: prev.name || currentUser.displayName || "",
      email: prev.email || currentUser.primaryEmail || "",
    }));
  }, [currentUser]);
  const [deliverySlots, setDeliverySlots] = useState<
    Awaited<ReturnType<typeof getCheckoutDeliverySlots>>
  >([]);
  const [deliverySlotId, setDeliverySlotId] = useState("");
  const [deliverySlotsLoading, setDeliverySlotsLoading] = useState(true);
  const [deliverySlotsError, setDeliverySlotsError] = useState("");
  const [deliverySlotsRevision, setDeliverySlotsRevision] = useState(0);
  const [spell, setSpell] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (contact.place === "pickup") {
      setDeliverySlots([]);
      setDeliverySlotId("");
      setDeliverySlotsLoading(false);
      setDeliverySlotsError("");
      return () => {
        active = false;
      };
    }

    setDeliverySlotsLoading(true);
    setDeliverySlotsError("");
    void getCheckoutDeliverySlots({ data: { place: contact.place } })
      .then((slots) => {
        if (!active) return;
        setDeliverySlots(slots);
        setDeliverySlotId((current) =>
          slots.some((slot) => slot.id === current) ? current : (slots[0]?.id ?? ""),
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDeliverySlots([]);
        setDeliverySlotId("");
        setDeliverySlotsError(
          error instanceof Error ? error.message : "Delivery windows could not be loaded.",
        );
      })
      .finally(() => {
        if (active) setDeliverySlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [contact.place, deliverySlotsRevision]);

  function set<K extends keyof OrderContact>(key: K, value: OrderContact[K]) {
    setContact((current) => ({ ...current, [key]: value }));
  }

  const selectedDeliverySlot = deliverySlots.find((slot) => slot.id === deliverySlotId);
  const deliveryFeeKes =
    contact.place === "pickup" ? 0 : (selectedDeliverySlot?.extra_fee_kes ?? 0);
  const { total: checkoutTotal, dueNow: checkoutDueNow } = priceCheckoutTotals(
    priced,
    deliveryFeeKes,
  );
  useEffect(() => {
    if (!ready || lines.length === 0) return;
    trackTelemetryEvent({
      eventType: "checkout_start",
      path: "/checkout",
      meta: {
        itemsCount: lines.reduce((sum, l) => sum + effectiveQty(l), 0),
        totalKes: checkoutDueNow,
      },
    });
    // Track once when checkout hydrates with cart items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const eta = readyDate(priced.slowest || 2, contact.place);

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

  const deliveryLabel =
    contact.place === "pickup"
      ? "Collect at Park Towers"
      : contact.place === "upcountry"
        ? `Upcountry${contact.town.trim() ? ` · ${contact.town.trim()}` : ""}`
        : "Nairobi delivery";

  async function submit() {
    if (!contact.name.trim() || contact.phone.trim().length < 9) {
      toast.error("Name and a phone number, so the proof can reach you.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) {
      toast.error("Add a valid email address for your Paystack receipt and order updates.");
      return;
    }
    if (contact.place !== "pickup" && !selectedDeliverySlot) {
      toast.error("Choose an available delivery window before continuing.");
      return;
    }
    if (!spell) {
      toast.error("Confirm you have re-read every name.");
      return;
    }
    setBusy(true);
    try {
      try {
        window.localStorage.setItem(
          "ta-saved-contact",
          JSON.stringify({
            name: contact.name.trim(),
            phone: contact.phone.trim(),
            email: contact.email.trim(),
            company: contact.company.trim(),
            kra: contact.kra.trim(),
          }),
        );
      } catch {
        // ignore storage errors
      }
      const checkout = await startCheckout({
        data: {
          lines: sanitizeLinesForServer(lines),
          contact: { ...contact, eventDate: contact.eventDate.trim(), email: contact.email.trim() },
          code: draft.code,
          deliverySlotId: selectedDeliverySlot?.id,
          acknowledgedTiming: false,
        },
      });
      window.location.assign(checkout.authorizationUrl);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't start secure payment. Your cart is still here; please try again.",
      );
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 pb-28 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:py-10 lg:pb-10">
      <div>
        <BackLink to="/cart" label="Back to cart" className="mb-4" />
        <nav aria-label="Order progress" className="mb-5 flex items-center gap-2 text-xs sm:gap-3">
          <Link to="/cart" className="text-stone hover:text-ink hover:underline">
            1. Cart
          </Link>
          <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
          <span aria-current="step" className="font-semibold text-ink">
            2. Checkout
          </span>
          <span className="h-px w-6 bg-line sm:w-8" aria-hidden="true" />
          <span className="text-stone">3. Approve proof</span>
        </nav>

        <details className="group mb-6 rounded-2xl border border-line bg-cream p-4 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 marker:hidden">
            <div>
              <p className="text-xs font-medium tracking-wider text-stone uppercase">
                Order summary ({lines.reduce((s, l) => s + effectiveQty(l), 0)} awards)
              </p>
              <p className="mt-0.5 font-display text-xl tabular-nums">
                {kes(checkoutDueNow)} due now
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink">
              Details <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="mt-4 border-t border-line pt-3 text-sm">
            <ul className="grid gap-2">
              {lines.map((line) => {
                const product = getProduct(line.slug, products);
                if (!product) return null;
                const count = effectiveQty(line);
                return (
                  <li key={line.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {product.name} × {count}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {kes(lineTotal(product, count, line.sizeId, line.addons))}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-ink-soft">
              Ready about {formatDay(eta)} · {deliveryLabel}
            </p>
          </div>
        </details>

        <Eyebrow>Checkout</Eyebrow>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">
          Review your details and pay securely.
        </h1>
        <p className="mt-3 max-w-xl rounded-xl border border-line bg-paper p-4 text-sm leading-relaxed text-ink-soft">
          You’ll pay securely through Touch Line Ltd’s Paystack checkout. Production only starts
          after you review and approve your engraving proof.
        </p>

        <section className="mt-6 rounded-2xl border border-line bg-cream p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl">1. Contact details</h2>
            {currentUser && !currentUser.isDevFallback ? (
              <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                Signed in as {currentUser.displayName || currentUser.primaryEmail}
              </span>
            ) : null}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Your name">
              <TextInput
                className="rounded-xl"
                autoComplete="name"
                value={contact.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </Field>
            <Field label="Phone / WhatsApp">
              <TextInput
                className="rounded-xl"
                autoComplete="tel"
                inputMode="tel"
                value={contact.phone}
                onChange={(e) => set("phone", e.target.value)}
                required
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Email" hint="For your Paystack receipt and proof link">
                <TextInput
                  type="email"
                  autoComplete="email"
                  className="rounded-xl"
                  value={contact.email}
                  onChange={(e) => set("email", e.target.value)}
                  required
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowCorpFields((v) => !v)}
                className="text-xs font-semibold text-brass-deep underline underline-offset-4 hover:text-ink"
              >
                {showCorpFields
                  ? "− Hide company & KRA PIN details"
                  : "+ Adding company / KRA PIN details? (Optional)"}
              </button>
            </div>
            {showCorpFields ? (
              <>
                <Field label="Organisation (optional)">
                  <TextInput
                    className="rounded-xl"
                    autoComplete="organization"
                    value={contact.company}
                    onChange={(e) => set("company", e.target.value)}
                  />
                </Field>
                <Field
                  label="KRA PIN (optional)"
                  hint="For company receipts. We do not invent a tax invoice number."
                >
                  <TextInput
                    className="rounded-xl"
                    value={contact.kra}
                    onChange={(e) => set("kra", e.target.value.toUpperCase())}
                  />
                </Field>
              </>
            ) : null}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-line bg-cream p-4 sm:p-5">
          <h2 className="font-display text-xl">2. Delivery method</h2>
          <div className="mt-4">
            <Field label="Delivery method">
              <select
                value={contact.place}
                onChange={(event) => {
                  const place = event.target.value as OrderContact["place"];
                  set("place", place);
                  setDeliverySlots([]);
                  setDeliverySlotId("");
                  setDeliverySlotsLoading(place !== "pickup");
                }}
                className="min-h-11 w-full rounded-xl border border-line bg-cream px-3 text-base"
              >
                <option value="nairobi">Nairobi delivery</option>
                <option value="upcountry">Upcountry courier</option>
                <option value="pickup">Collect at Park Towers</option>
              </select>
            </Field>
          </div>

          {contact.place === "upcountry" ? (
            <div className="mt-3">
              <Field label="Destination town / county">
                <TextInput
                  className="rounded-xl"
                  placeholder="e.g. Nakuru, Mombasa, Eldoret"
                  value={contact.town}
                  onChange={(e) => set("town", e.target.value)}
                />
              </Field>
            </div>
          ) : contact.place === "pickup" ? (
            <div className="mt-3 rounded-xl border border-line bg-paper p-3.5 text-sm text-ink-soft">
              <p className="font-medium text-ink">Collection at {BRAND.address}</p>
              <p className="mt-1 text-xs">{BRAND.hours}. No delivery fee is added.</p>
            </div>
          ) : null}

          {contact.place !== "pickup" ? (
            <div className="mt-4">
              <Field
                label="Preferred delivery window"
                hint="A time-of-day preference for when your piece is ready, not a reserved date. The fee is added to your order and Paystack total."
              >
                <select
                  value={deliverySlotId}
                  onChange={(event) => setDeliverySlotId(event.target.value)}
                  disabled={deliverySlotsLoading || deliverySlots.length === 0}
                  required
                  className="min-h-11 w-full rounded-xl border border-line bg-cream px-3 text-base disabled:opacity-60"
                >
                  <option value="">
                    {deliverySlotsLoading ? "Loading available windows…" : "Choose a window"}
                  </option>
                  {deliverySlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.name} · {String(slot.start_hour).padStart(2, "0")}:00–
                      {String(slot.end_hour).padStart(2, "0")}:00 · {kes(slot.extra_fee_kes)}
                    </option>
                  ))}
                </select>
              </Field>
              {deliverySlotsError ? (
                <p role="alert" className="mt-2 text-sm text-brass-deep">
                  {deliverySlotsError}{" "}
                  <button
                    type="button"
                    className="underline underline-offset-2"
                    onClick={() => setDeliverySlotsRevision((revision) => revision + 1)}
                  >
                    Try again
                  </button>
                </p>
              ) : null}
              {!deliverySlotsLoading && !deliverySlotsError && deliverySlots.length === 0 ? (
                <p role="status" className="mt-2 text-sm text-brass-deep">
                  No delivery windows are available for this destination yet. Please contact the
                  desk or choose collection.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Event / presentation date (optional)"
              hint="Helps our workshop prioritize your proof & dispatch."
            >
              <TextInput
                type="date"
                className="rounded-xl"
                value={contact.eventDate}
                onChange={(e) => set("eventDate", e.target.value)}
              />
            </Field>
            <Field label="Note for the desk (optional)">
              <TextArea
                className="rounded-xl"
                placeholder="Building gate, evening surprise instructions, or engraving notes"
                value={contact.note}
                onChange={(e) => set("note", e.target.value)}
              />
            </Field>
          </div>

          {(() => {
            const daysLeft = daysUntilDate(contact.eventDate);
            if (daysLeft === null || daysLeft > 3 || daysLeft < 0) return null;
            return (
              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-bold">
                      Urgent Date ({daysLeft === 0 ? "Today" : daysLeft === 1 ? "Tomorrow" : `In ${daysLeft} days`})
                    </p>
                    <p className="mt-0.5 leading-relaxed text-amber-900">
                      For same-day, next-day, or evening presentations, confirm live blank &amp;
                      engraver availability with our desk before paying.
                    </p>
                  </div>
                </div>
                <a
                  href={waLink(
                    `Hello TouchAwards, urgent event check:\n• Event Date: ${contact.eventDate}\n• Items: ${lines.length} line(s), Total: ${kes(checkoutTotal)}\n• Place: ${deliveryLabel}\nCan you confirm rush engraving & delivery?`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <MessageCircle className="size-3.5" aria-hidden="true" />
                  Confirm Rush on WhatsApp
                </a>
              </div>
            );
          })()}
        </section>

        <section className="mt-5 rounded-2xl border border-line bg-cream p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brass-deep" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl">3. Proof check &amp; Paystack payment</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Pay by M-Pesa, Visa, or Mastercard via Paystack. TouchAwards never sees or stores
                your card details.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-paper p-3.5 text-xs text-ink-soft">
            <p className="font-medium tracking-wider text-stone uppercase">
              Wording queued for proof
            </p>
            <ul className="mt-2 grid gap-1.5">
              {lines.map((line) => {
                const product = getProduct(line.slug, products);
                const firstText =
                  line.names[0] ||
                  line.engraving.lines.filter(Boolean).join(" · ") ||
                  "Wording to confirm on proof";
                return (
                  <li key={line.id} className="truncate">
                    <span className="font-medium text-ink">{product?.name ?? line.slug}</span>:{" "}
                    {firstText}
                    {line.names.length > 1 ? ` (+${line.names.length - 1} more names)` : ""}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 grid gap-3 text-sm">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                className="mt-1 accent-(--color-brass)"
                checked={spell}
                onChange={(e) => setSpell(e.target.checked)}
              />
              <span>
                I have re-read every name and line. The proof I approve next is what will be
                engraved.
              </span>
            </label>
          </div>

          <Button
            type="button"
            className="mt-5 w-full rounded-xl sm:w-auto"
            disabled={
              busy ||
              (contact.place !== "pickup" &&
                (deliverySlotsLoading || !selectedDeliverySlot || Boolean(deliverySlotsError)))
            }
            onClick={() => void submit()}
          >
            <Lock className="size-4" aria-hidden="true" />
            {busy ? "Opening secure checkout…" : `Pay securely · ${kes(checkoutDueNow)}`}
          </Button>
        </section>
      </div>

      <aside className="hidden h-fit overflow-hidden rounded-2xl border border-line bg-cream shadow-(--shadow-border) lg:sticky lg:top-24 lg:block">
        <div className="border-b border-[#e5bf68]/20 bg-[#1b0d0f] px-5 py-4 text-[#fff8eb]">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#f2d58e] uppercase">
            Paystack · KES Checkout
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#fff8eb]">Order summary</h2>
        </div>
        <div className="p-5">
          <ul className="grid gap-3 text-sm">
            {lines.map((line) => {
              const product = getProduct(line.slug, products);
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
                      {size ? (
                        <span className="block text-xs font-normal text-stone">
                          {size.label} size
                        </span>
                      ) : null}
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
                  {line.engraving.customizationPayload?.customization_type ? (
                    <p className="mt-1 text-xs font-medium text-brass-deep">
                      Studio Proof: {line.engraving.customizationPayload.customization_type}
                      {line.engraving.customSummary ? ` · ${line.engraving.customSummary}` : ""}
                    </p>
                  ) : line.engraving.lines.filter(Boolean).length >
                    (line.names.length > 0 ? 1 : 0) ? (
                    <p className="mt-1 text-xs text-stone">
                      Engraving:{" "}
                      {line.engraving.lines
                        .filter(
                          (text, index) => Boolean(text) && !(index === 0 && line.names.length > 0),
                        )
                        .join(" · ")}
                    </p>
                  ) : null}
                  {extras.length > 0 ? (
                    <p className="mt-1 text-xs text-stone">Extras: {extras.join(", ")}</p>
                  ) : null}
                  {line.engraving.logo ? (
                    <p className="mt-1 text-xs text-stone">
                      Logo file stays in this browser; attach the original separately when
                      requested.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-ink-soft">
            Ready about {formatDay(eta)} if you approve today.
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            {deliveryLabel}
            {selectedDeliverySlot ? ` · ${selectedDeliverySlot.name}` : ""}
          </p>
          <dl className="mt-4 grid gap-1 text-sm">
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
            {contact.place !== "pickup" ? (
              <div className="flex justify-between">
                <dt>Delivery window</dt>
                <dd className="text-right">
                  {selectedDeliverySlot
                    ? `${selectedDeliverySlot.name} · ${kes(deliveryFeeKes)}`
                    : deliverySlotsLoading
                      ? "Loading…"
                      : "Choose a window"}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between text-base font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{kes(checkoutTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{priced.deposit ? "Deposit due before engraving" : "Due"}</dt>
              <dd className="tabular-nums">{kes(checkoutDueNow)}</dd>
            </div>
          </dl>
          {priced.deposit ? (
            <p className="mt-3 text-xs text-stone">
              Orders from KSh 50,000: half of the awards plus the full delivery fee now; the rest
              before dispatch.
            </p>
          ) : null}
        </div>
      </aside>

      <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-40 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-stone">
              {priced.deposit ? "50% deposit + delivery" : `Ready ${formatDay(eta)}`}
            </p>
            <p className="truncate font-display text-xl font-semibold text-ink tabular-nums">
              {kes(checkoutDueNow)}
            </p>
          </div>
          <Button
            type="button"
            className="brass-sheen min-h-12 shrink-0 rounded-xl px-5"
            disabled={
              busy ||
              (contact.place !== "pickup" &&
                (deliverySlotsLoading || !selectedDeliverySlot || Boolean(deliverySlotsError)))
            }
            onClick={() => void submit()}
          >
            <Lock className="size-4" aria-hidden="true" />
            {busy ? "Opening…" : "Pay securely"}
          </Button>
        </div>
      </div>
    </div>
  );
}
