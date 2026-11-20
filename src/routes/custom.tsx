import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow } from "@/components/ui";
import { getProduct, unitPrice } from "@/lib/catalog";
import { blankEngraving, useShop } from "@/lib/store";
import { kes } from "@/lib/utils";

const BASES = ["rising-star", "sail-plate", "ink-tower", "clear-round", "africa-crest", "heritage-shield", "facet-column", "verde-ring"];

export const Route = createFileRoute("/custom")({
  component: CustomPage,
  head: () => ({
    meta: [
      { title: "Custom awards · Touchline Awards" },
      { name: "description", content: "Choose a base, place your logo and wording, and approve a proof before we cut." },
    ],
  }),
});

function CustomPage() {
  const bases = BASES.map((slug) => getProduct(slug)).filter((p) => p != null);
  const [slug, setSlug] = useState(bases[0]?.slug ?? "");
  const product = getProduct(slug) ?? bases[0];
  const [engraving, setEngraving] = useState(blankEngraving);
  const [qty, setQty] = useState(1);
  const addLine = useShop((s) => s.addLine);

  if (!product) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Eyebrow>Custom</Eyebrow>
      <h1 className="mt-2 max-w-2xl font-display text-4xl sm:text-5xl">Your mark, on a piece we already know how to make.</h1>
      <p className="mt-4 max-w-xl text-ink-soft">
        Pick a base, set the wording, and add a logo if the plate can carry it. What you see here is a guide. The proof we send is the contract, and nothing is cut before you approve it.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <AwardPreview product={product} engraving={engraving} className="aspect-[4/5] w-full" />
          <p className="mt-2 text-xs text-stone">
            The sample lettering in our photographs belongs to the product shot, not to a client list.
          </p>
        </div>
        <div className="grid gap-6">
          <div>
            <p className="mb-2 text-sm text-ink-soft">Base</p>
            <div className="grid grid-cols-4 gap-2">
              {bases.map((base) => (
                <button
                  key={base.slug}
                  type="button"
                  onClick={() => setSlug(base.slug)}
                  className={
                    base.slug === product.slug
                      ? "border border-ink bg-cream p-1"
                      : "border border-line bg-cream p-1"
                  }
                  aria-label={base.name}
                >
                  <img src={base.image} alt="" className="aspect-square w-full object-contain" />
                </button>
              ))}
            </div>
            <p className="mt-3 font-display text-2xl">{product.name}</p>
            <p className="text-sm text-ink-soft">{product.blurb}</p>
            <p className="mt-1 text-sm tabular-nums">From {kes(unitPrice(product, qty))} each at {qty}</p>
          </div>
          <div id="engrave">
            <EngraveFields product={product} value={engraving} onChange={setEngraving} />
          </div>
          <label className="block text-sm text-ink-soft">
            Quantity
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 min-h-11 w-28 border border-line bg-cream px-3 text-base"
            />
          </label>
          <Button
            type="button"
            onClick={() => {
              addLine({
                slug: product.slug,
                qty,
                sizeId: product.sized ? "classic" : undefined,
                engraving,
                names: engraving.lines[0] ? [engraving.lines[0]] : [],
                addons: [],
              });
              toast.success(`${product.name} is in the cart. The proof still comes before we cut.`);
            }}
          >
            Add this custom piece
          </Button>
          <Link to="/cart" className="text-sm underline">
            Go to cart
          </Link>
        </div>
      </div>

      <section className="mt-16 grid gap-8 border-t border-line pt-12 lg:grid-cols-2">
        <div>
          <Eyebrow>Nothing in the range fits</Eyebrow>
          <h2 className="mt-2 font-display text-3xl">Ask for a bespoke brief</h2>
          <p className="mt-3 text-sm text-ink-soft">
            Tell us the occasion, the quantity, the date, and what it has to feel like. We reply within one working day with a quote, not a catalogue dump. Logos and sketches can come across on WhatsApp after the request.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-2">
            {["/products/AWD-064-01.jpeg", "/products/AWD-208-01.jpeg", "/products/AWD-203.jpg"].map((src) => (
              <img key={src} src={src} alt="Example of engraved or branded award work" className="aspect-[3/4] w-full object-cover" />
            ))}
          </div>
        </div>
        <QuoteForm interest="Bespoke award" />
      </section>
    </div>
  );
}
