import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow, Field, TextArea, TextInput } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { PACKS, PRODUCTS, getProduct, lineTotal, unitPrice, type FontId } from "@/lib/catalog";
import { blankEngraving, useShop } from "@/lib/store";
import { kes } from "@/lib/utils";

export const Route = createFileRoute("/bulk")({
  component: BulkPage,
  head: () => ({
    meta: [
      { title: "Bulk and quotes · Touchline Awards" },
      { name: "description", content: "One proof, many names, volume pricing, and a quote a finance colleague can read." },
    ],
  }),
});

function parseNames(text: string) {
  return text
    .split(/\n/)
    .map((line) => line.split(",")[0]?.trim() ?? "")
    .filter(Boolean);
}

function BulkPage() {
  const addLine = useShop((s) => s.addLine);
  const [slug, setSlug] = useState("star-plaque");
  const product = getProduct(slug) ?? PRODUCTS[0];
  const [namesText, setNamesText] = useState("Amina Hassan\nJames Otieno\nWanjiku Njeri");
  const [line2, setLine2] = useState("Employee of the Month");
  const [line3, setLine3] = useState(String(new Date().getFullYear()));
  const [font, setFont] = useState<FontId>("classic");
  const names = useMemo(() => parseNames(namesText), [namesText]);
  const engraving = { lines: [names[0] ?? "", line2, line3] as [string, string, string], font };
  const qty = Math.max(names.length, 1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Eyebrow>Bulk and corporate</Eyebrow>
      <h1 className="mt-2 max-w-2xl font-display text-4xl sm:text-5xl">One proof. Every name. A price your boss can follow.</h1>
      <p className="mt-4 max-w-xl text-ink-soft">
        Paste the list. Lines two and three stay the same across the run, unless a row needs its own citation — tell us that in the quote. Volume price is taken from the number of names, not from a phone call.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="grid gap-4">
          <Field label="Award">
            <select
              value={product.slug}
              onChange={(e) => setSlug(e.target.value)}
              className="min-h-11 w-full border border-line bg-cream px-3 text-base"
            >
              {PRODUCTS.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name} — from {kes(item.prices[0])}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Shared award line">
            <TextInput value={line2} onChange={(e) => setLine2(e.target.value.slice(0, 36))} />
          </Field>
          <Field label="Organisation or year">
            <TextInput value={line3} onChange={(e) => setLine3(e.target.value.slice(0, 36))} />
          </Field>
          <div>
            <p className="mb-2 text-sm text-ink-soft">Lettering</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["classic", "Classic"],
                  ["modern", "Modern"],
                  ["caps", "Capitals"],
                ] as [FontId, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFont(id)}
                  className={
                    font === id
                      ? "min-h-11 border border-ink bg-ink px-3 text-sm text-cream"
                      : "min-h-11 border border-line bg-cream px-3 text-sm"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Field label="Names" hint="One name per line. Pasted from a spreadsheet, we keep the first column.">
            <TextArea value={namesText} onChange={(e) => setNamesText(e.target.value)} />
          </Field>
          <p className="text-sm">
            {names.length} names · {kes(unitPrice(product, qty))} each ·{" "}
            <span className="tabular-nums">{kes(lineTotal(product, qty, "classic", []))}</span> before a box or ribbon
          </p>
          <Button
            type="button"
            disabled={names.length === 0}
            onClick={() => {
              addLine({
                slug: product.slug,
                qty: names.length,
                sizeId: product.sized ? "classic" : undefined,
                engraving,
                names,
                addons: [],
              });
              toast.success(`${names.length} names added as one line. You can still edit them in the cart.`);
            }}
          >
            Add the name list to cart
          </Button>
        </div>
        <div>
          <AwardPreview product={product} engraving={engraving} className="aspect-[4/5] w-full" />
          <p className="mt-3 text-sm text-ink-soft">
            Previewing {names[0] || "the first name"}. Cycle is unnecessary here — every name uses the same second and third lines, and you will see the full list on the proof.
          </p>
          <ol className="mt-4 max-h-48 overflow-auto border border-line bg-cream text-sm">
            {names.map((name, index) => (
              <li key={`${index}-${name}`} className="flex gap-3 border-b border-line px-3 py-2 last:border-0">
                <span className="w-6 tabular-nums text-stone">{index + 1}</span>
                {name}
              </li>
            ))}
          </ol>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="font-display text-3xl">Starting packs</h2>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          A matched set, not five unrelated shapes. Add a pack, then paste names onto the pieces that need them.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {PACKS.map((pack) => {
            const total = pack.items.reduce((sum, item) => {
              const piece = getProduct(item.slug);
              return piece ? sum + lineTotal(piece, item.qty, "classic", []) : sum;
            }, 0);
            return (
              <article key={pack.id} className="border border-line bg-cream p-5">
                <h3 className="font-display text-2xl">{pack.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">{pack.blurb}</p>
                <ul className="mt-3 text-sm">
                  {pack.items.map((item) => (
                    <li key={item.slug + item.note}>
                      {item.qty} × {getProduct(item.slug)?.name} · {item.note}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 tabular-nums">{kes(total)}</p>
                <Button
                  type="button"
                  variant="brass"
                  className="mt-4"
                  onClick={() => {
                    for (const item of pack.items) {
                      const piece = getProduct(item.slug);
                      if (!piece) continue;
                      addLine({
                        slug: item.slug,
                        qty: item.qty,
                        sizeId: piece.sized ? "classic" : undefined,
                        engraving: { ...blankEngraving(), lines: ["", item.note, ""] },
                        names: [],
                        addons: [],
                      });
                    }
                    toast.success(`${pack.title} is in the cart.`);
                  }}
                >
                  Add pack
                </Button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-14 grid gap-10 border-t border-line pt-12 lg:grid-cols-2">
        <div>
          <Eyebrow>Procurement</Eyebrow>
          <h2 className="mt-2 font-display text-3xl">What a tender pack can say today</h2>
          <ul className="mt-4 grid gap-2 text-sm text-ink-soft">
            <li>Company: {BRAND.parent}</li>
            <li>Awards desk: {BRAND.name}, {BRAND.address}</li>
            <li>Email: {BRAND.email}</li>
            <li>Phone: {BRAND.phoneDisplay}</li>
            <li>Sister shop: {BRAND.sister}</li>
          </ul>
          <p className="mt-4 text-sm text-ink-soft">
            KRA PIN, VAT treatment, and a numbered tax invoice are confirmed with our accountant before we put them on a tender. This page will not invent them. Orders from KSh 50,000 take a 50% deposit before engraving. Credit terms are not offered on the site.
          </p>
          <Link to="/about" className="mt-4 inline-block text-sm underline">
            Why the desk is set up this way
          </Link>
        </div>
        <div>
          <h2 className="font-display text-2xl">Request a written quote</h2>
          <p className="mt-2 mb-4 text-sm text-stone">Within one working day. Saved on this device, and easy to forward on WhatsApp.</p>
          <QuoteForm interest="" />
        </div>
      </section>
    </div>
  );
}
