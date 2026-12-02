import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow } from "@/components/ui";
import { getBrandingMethod, getBrandingProfile, getDefaultBrandingMethod } from "@/lib/branding";
import { getProduct, lineTotal, unitPrice } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { blankEngraving, useShop } from "@/lib/store";
import { canonicalUrl } from "@/lib/seo";
import { kes } from "@/lib/utils";

const BASES = [
  "rising-star",
  "sail-plate",
  "ink-tower",
  "clear-round",
  "africa-crest",
  "heritage-shield",
  "facet-column",
  "verde-ring",
];

export const Route = createFileRoute("/custom")({
  component: CustomPage,
  head: () => ({
    meta: [
      { title: "Custom Trophy & Award Design in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Personalise a trophy or award with names, wording and a logo. Preview your design, save it to your cart, and review the final proof before engraving.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/custom") }],
  }),
});

function CustomPage() {
  const { products } = useCatalog();
  const bases = BASES.map((slug) => getProduct(slug, products)).filter((p) => p != null);
  const [slug, setSlug] = useState(bases[0]?.slug ?? "");
  const product = getProduct(slug, products) ?? bases[0];
  const [engraving, setEngraving] = useState(blankEngraving);
  const [qty, setQty] = useState(1);
  const addLine = useShop((s) => s.addLine);
  const brandingProfile = product ? getBrandingProfile(product) : null;
  const brandingMethod = product ? getBrandingMethod(product, engraving.brandingMethod) : undefined;

  if (!product) return null;

  const sizeId = product.sized ? "classic" : undefined;
  const singleUnit = unitPrice(product, 1, sizeId);
  const unitEstimate = unitPrice(product, qty, sizeId);
  const savingsPct =
    singleUnit > unitEstimate ? Math.round(((singleUnit - unitEstimate) / singleUnit) * 100) : 0;
  const totalEstimate = lineTotal(product, qty, sizeId, []);

  function saveDesign() {
    addLine({
      slug: product.slug,
      qty,
      sizeId,
      engraving: {
        ...engraving,
        brandingMethod: brandingMethod?.id,
        logoScale: engraving.logoScale ?? 1,
      },
      names: engraving.lines[0] ? [engraving.lines[0]] : [],
      addons: [],
    });
    toast.success(`${product.name} saved to your cart on this browser.`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="border-b border-line pb-6 sm:pb-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>Custom trophies & awards</Eyebrow>
            <h1 className="mt-2 max-w-3xl font-display text-4xl leading-tight sm:text-5xl">
              Make your award personal.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft">
              Choose a piece, add names or a message, and include a logo if you have one. Preview
              the layout here, then confirm the marking method, finish and final proof with our team
              before engraving.
            </p>
          </div>
          <a
            href="#bespoke"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium transition-colors hover:border-brass focus-visible:outline-2 focus-visible:outline-brass"
          >
            Need a bespoke piece? <ArrowRight className="size-4" />
          </a>
        </div>
        <ol
          aria-label="Custom award steps"
          className="mt-7 grid gap-2 border-t border-line pt-5 text-sm sm:grid-cols-3"
        >
          {[
            ["Choose a base", "step-base"],
            ["Add your details", "step-details"],
            ["Review your design", "live-proof"],
          ].map(([label, target], index) => (
            <li key={target}>
              <a
                href={`#${target}`}
                className="flex min-h-11 items-center gap-3 text-ink-soft transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-brass"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-cream text-xs tabular-nums text-ink">
                  0{index + 1}
                </span>
                {label}
              </a>
            </li>
          ))}
        </ol>
      </header>

      <div className="mt-7 grid gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="grid content-start gap-4">
          <section
            id="step-base"
            className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 sm:p-5"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper text-sm font-medium tabular-nums">
                01
              </span>
              <div>
                <h2 className="font-display text-2xl">Choose a base</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Each piece has a specific face for its mark.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {bases.map((base) => {
                const profile = getBrandingProfile(base);
                const selected = base.slug === product.slug;
                return (
                  <button
                    key={base.slug}
                    type="button"
                    onClick={() => {
                      setSlug(base.slug);
                      setEngraving((current) => ({
                        ...current,
                        brandingMethod: getDefaultBrandingMethod(base),
                      }));
                    }}
                    className={
                      selected
                        ? "group relative grid content-start gap-2 rounded-xl border border-ink bg-paper-deep p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brass"
                        : "group relative grid content-start gap-2 rounded-xl border border-line bg-cream p-2 text-left transition-colors hover:border-brass focus-visible:outline-2 focus-visible:outline-brass"
                    }
                    aria-label={`${base.name}, ${profile.surfaceLabel}`}
                    aria-pressed={selected}
                  >
                    {selected ? (
                      <span className="absolute right-2 top-2 z-10 grid size-6 place-items-center rounded-full bg-ink text-cream">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                    ) : null}
                    <span className="grid aspect-square place-items-center overflow-hidden rounded-lg bg-paper">
                      <img
                        src={base.image}
                        alt=""
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    </span>
                    <span className="text-xs font-medium leading-snug text-ink sm:text-sm">
                      {base.name}
                    </span>
                    <span className="text-xs leading-snug text-stone">{profile.surfaceLabel}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            id="step-details"
            className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 sm:p-5"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper text-sm font-medium tabular-nums">
                  02
                </span>
                <div>
                  <h2 className="font-display text-2xl">Add your details</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    Set the wording, choose a marking method, and add artwork if you have it.
                  </p>
                </div>
              </div>
              <a
                href="#live-proof"
                className="shrink-0 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs font-medium text-ink lg:hidden"
              >
                Preview ↓
              </a>
            </div>
            <EngraveFields product={product} value={engraving} onChange={setEngraving} />
          </section>
        </div>

        <aside id="live-proof" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-2xl border border-line bg-cream p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <Eyebrow>Step 03 · Live preview</Eyebrow>
                <h2 className="mt-1 font-display text-2xl">{product.name}</h2>
              </div>
              <span className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-ink-soft">
                Visual guide
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-line bg-paper-deep">
              <AwardPreview
                product={product}
                engraving={engraving}
                className="aspect-square w-full sm:aspect-4/5"
              />
            </div>
            <p className="mt-3 text-sm text-ink-soft">
              {brandingMethod
                ? `${brandingMethod.label} · ${brandingProfile?.surfaceLabel}`
                : `${brandingProfile?.surfaceLabel} · confirm the marking method with our team`}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stone">
              This browser preview is approximate, not a production proof. Confirm final placement,
              contrast, wording, and finish before manufacture.
            </p>

            <div className="mt-5 rounded-xl border border-line bg-paper p-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <label className="block text-sm font-medium text-ink">
                  Quantity
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 min-h-11 w-28 rounded-lg border border-line bg-cream px-3 text-base"
                  />
                </label>
                <div className="text-right">
                  <p className="text-xs text-ink-soft">
                    Estimated unit price{savingsPct > 0 ? ` · save ${savingsPct}%` : ""}
                  </p>
                  <p className="mt-0.5 font-display text-xl tabular-nums">{kes(unitEstimate)}</p>
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-line pt-3">
                <span className="text-sm text-ink-soft">Base award estimate</span>
                <span className="font-medium tabular-nums">{kes(totalEstimate)}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone">
                Custom branding may affect the final price; our team will confirm it with your
                proof.
              </p>
              <Button type="button" onClick={saveDesign} className="mt-4 w-full rounded-lg">
                Save design to cart <ArrowRight className="size-4" />
              </Button>
              <Link
                to="/cart"
                className="mt-3 flex min-h-11 items-center justify-center text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-brass"
              >
                Review and prepare your request
              </Link>
              <p className="mt-1 text-center text-xs leading-relaxed text-stone">
                Saved on this browser. Attach your original logo file when you send the request from
                your cart.
              </p>
            </div>
          </section>
        </aside>
      </div>

      <section id="bespoke" className="mt-14 scroll-mt-24 border-t border-line pt-10">
        <div className="mb-6 max-w-2xl">
          <Eyebrow>Nothing in the range fits?</Eyebrow>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">Ask for a bespoke brief.</h2>
          <p className="mt-3 text-base leading-relaxed text-ink-soft">
            Tell us the occasion, quantity, date, and what the award should feel like. Your request
            is saved on this browser until you choose WhatsApp or email to send it. Artwork can be
            shared with the team after your request.
          </p>
        </div>
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-8">
          <div className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
            <p className="mb-4 text-sm font-medium">A few examples</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                "/products/AWD-064-01.webp",
                "/products/AWD-208-01.webp",
                "/products/AWD-203.webp",
              ].map((src) => (
                <img
                  key={src}
                  src={src}
                  alt="Example of engraved or branded award work"
                  loading="lazy"
                  className="aspect-3/4 w-full rounded-lg border border-line bg-cream object-cover"
                />
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-stone">
              Examples are for inspiration; materials and finishes vary by brief.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-cream p-4 sm:p-5">
            <QuoteForm interest="Bespoke award" />
          </div>
        </div>
      </section>
    </div>
  );
}
