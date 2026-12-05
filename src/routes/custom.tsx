import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Eye, Grid2x2, Sparkles, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow } from "@/components/ui";
import { getBrandingMethod, getBrandingProfile, getDefaultBrandingMethod } from "@/lib/branding";
import { getProduct, lineTotal, materialLabel, unitPrice } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { blankEngraving, useShop } from "@/lib/store";
import { canonicalUrl } from "@/lib/seo";
import { cn, kes } from "@/lib/utils";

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
  const [backdrop, setBackdrop] = useState<"obsidian" | "parchment">("obsidian");
  const [showGuide, setShowGuide] = useState(true);
  const [zoomMode, setZoomMode] = useState<"stage" | "plate">("stage");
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
    <div className="pb-24 lg:pb-12">
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-8 sm:px-6 sm:py-12">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/[0.05] px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Custom Engraving Workbench · {bases.length} studio bases</span>
              </div>
              <h1 className="mt-3 max-w-3xl font-display text-3xl leading-[1.04] text-[#fff8eb] sm:text-5xl">
                Make your award personal—inspect the plate before we cut.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
                Pick a base silhouette, test real lettering &amp; crest scaling inside the printable
                zone, and save it to your cart. Final production starts only after proof sign-off.
              </p>
            </div>
            <a
              href="#bespoke"
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-white/25 bg-white/[0.06] px-4 text-sm font-medium text-[#fff8eb] backdrop-blur-sm transition-colors hover:border-[#e5bf68]"
            >
              Need a bespoke silhouette? <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>

          <ol
            aria-label="Custom award steps"
            className="mt-6 grid gap-2 border-t border-white/12 pt-5 text-sm sm:grid-cols-3"
          >
            {[
              ["Choose a base silhouette", "step-base"],
              ["Place wording, method & crest", "step-details"],
              ["Inspect plate & save proof guide", "live-proof"],
            ].map(([label, target], index) => (
              <li key={target}>
                <a
                  href={`#${target}`}
                  className="flex min-h-11 items-center gap-3 text-[#fff8eb]/80 transition-colors hover:text-[#f2d58e]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#e5bf68]/35 bg-white/[0.06] font-mono text-xs tabular-nums text-[#f2d58e]">
                    0{index + 1}
                  </span>
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="grid content-start gap-5 lg:col-span-6">
            <section
              id="step-base"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 shadow-[var(--shadow-border)] sm:p-5"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                  01
                </span>
                <div>
                  <h2 className="font-display text-2xl">Choose a base</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    Each trophy silhouette maps its own safe plate zone and marking surface.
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
                      className={cn(
                        "spotlight-card group relative grid content-start gap-2 rounded-xl border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brass",
                        selected
                          ? "border-ink bg-paper-deep shadow-xs"
                          : "border-line bg-cream hover:border-brass",
                      )}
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
                          className="h-full w-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.04]"
                        />
                      </span>
                      <span className="text-xs font-medium leading-snug text-ink sm:text-sm">
                        {base.name}
                      </span>
                      <span className="font-mono text-[10px] leading-snug text-stone">
                        {materialLabel(base.material)} · {kes(unitPrice(base, 1, base.sized ? "classic" : undefined))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section
              id="step-details"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 shadow-[var(--shadow-border)] sm:p-5"
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                    02
                  </span>
                  <div>
                    <h2 className="font-display text-2xl">Add your details</h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      Test lines, lettering font, marking technique, or upload a preview logo.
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

          <aside id="live-proof" className="scroll-mt-24 lg:sticky lg:top-24 lg:col-span-6 lg:self-start">
            <section className="hero-obsidian-stage overflow-hidden rounded-3xl border border-[#e5bf68]/30 p-4 text-[#fff8eb] shadow-[0_24px_54px_rgb(20_8_10/28%)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                    Step 03 · Specimen Bench
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-[#fff8eb]">{product.name}</h2>
                </div>
                <span className="rounded-full border border-[#e5bf68]/35 bg-white/[0.06] px-3 py-1 font-mono text-[11px] text-[#f2d58e]">
                  {product.cm} · {product.lead}d after proof
                </span>
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-white/15 bg-black/30 p-0.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => setBackdrop("obsidian")}
                    aria-pressed={backdrop === "obsidian"}
                    className={cn(
                      "rounded-full px-3 py-1 transition-colors",
                      backdrop === "obsidian"
                        ? "bg-[#c79a32] font-semibold text-[#230c0f]"
                        : "text-[#fff8eb]/75 hover:text-[#fff8eb]",
                    )}
                  >
                    Velvet stage
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackdrop("parchment")}
                    aria-pressed={backdrop === "parchment"}
                    className={cn(
                      "rounded-full px-3 py-1 transition-colors",
                      backdrop === "parchment"
                        ? "bg-[#fffdf8] font-semibold text-[#712125]"
                        : "text-[#fff8eb]/75 hover:text-[#fff8eb]",
                    )}
                  >
                    Daylight
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowGuide((g) => !g)}
                    aria-pressed={showGuide}
                    className={cn(
                      "inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] transition-colors",
                      showGuide
                        ? "border-[#e5bf68] bg-[#e5bf68]/15 text-[#f2d58e]"
                        : "border-white/20 bg-white/[0.05] text-[#fff8eb]/75 hover:border-[#e5bf68]/60",
                    )}
                  >
                    <Grid2x2 className="size-3" aria-hidden="true" />
                    Plate guide
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomMode((z) => (z === "stage" ? "plate" : "stage"))}
                    aria-pressed={zoomMode === "plate"}
                    className={cn(
                      "inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] transition-colors",
                      zoomMode === "plate"
                        ? "border-[#e5bf68] bg-[#e5bf68]/15 text-[#f2d58e]"
                        : "border-white/20 bg-white/[0.05] text-[#fff8eb]/75 hover:border-[#e5bf68]/60",
                    )}
                  >
                    {zoomMode === "plate" ? (
                      <>
                        <ZoomOut className="size-3" aria-hidden="true" /> Full stage
                      </>
                    ) : (
                      <>
                        <ZoomIn className="size-3" aria-hidden="true" /> Zoom plate
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/15">
                <AwardPreview
                  product={product}
                  engraving={engraving}
                  backdrop={backdrop}
                  showGuide={showGuide}
                  zoomMode={zoomMode}
                  className="aspect-square w-full sm:aspect-4/5"
                />
              </div>

              <p className="mt-3 text-sm text-[#fff8eb]/85">
                {brandingMethod
                  ? `${brandingMethod.label} · ${brandingProfile?.surfaceLabel}`
                  : `${brandingProfile?.surfaceLabel} · confirm the marking method with our team`}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#fff8eb]/65">
                Browser visual guide only — our team sends a locked production proof for final
                sign-off before laser/sandblast begins.
              </p>

              <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <label className="block font-mono text-[11px] tracking-wider text-[#f2d58e] uppercase">
                      Quantity
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={qty}
                          onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                          className="min-h-11 w-24 rounded-lg border border-white/25 bg-[#16090b] px-3 font-sans text-base text-[#fff8eb]"
                        />
                        <div className="flex gap-1">
                          {[1, 10, 25].map((presetQty) => (
                            <button
                              key={presetQty}
                              type="button"
                              onClick={() => setQty(presetQty)}
                              className={cn(
                                "min-h-11 rounded-lg border px-2.5 font-mono text-xs transition-colors",
                                qty === presetQty
                                  ? "border-[#e5bf68] bg-[#c79a32] font-semibold text-[#230c0f]"
                                  : "border-white/20 bg-white/[0.05] text-[#fff8eb]/80 hover:border-[#e5bf68]",
                              )}
                            >
                              {presetQty}
                            </button>
                          ))}
                        </div>
                      </div>
                    </label>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[11px] text-[#fff8eb]/75">
                      Unit price{savingsPct > 0 ? ` · save ${savingsPct}%` : ""}
                    </p>
                    <p className="mt-0.5 font-display text-xl tabular-nums text-[#f2d58e]">
                      {kes(unitEstimate)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-white/12 pt-3">
                  <span className="text-sm text-[#fff8eb]/80">Base award estimate</span>
                  <span className="font-display text-2xl tabular-nums text-[#fff8eb]">
                    {kes(totalEstimate)}
                  </span>
                </div>

                <Button
                  type="button"
                  onClick={saveDesign}
                  variant="brass"
                  className="mt-4 w-full rounded-xl"
                >
                  Save design to cart <ArrowRight className="size-4" />
                </Button>
                <Link
                  to="/cart"
                  className="mt-3 flex min-h-11 items-center justify-center text-sm font-medium text-[#f2d58e] underline decoration-white/25 underline-offset-4 hover:decoration-[#e5bf68]"
                >
                  Review and prepare your request
                </Link>
              </div>
            </section>
          </aside>
        </div>

        <section id="bespoke" className="mt-14 scroll-mt-24 border-t border-line pt-10">
          <div className="mb-6 max-w-2xl">
            <Eyebrow>Nothing in the range fits?</Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">Ask for a bespoke brief.</h2>
            <p className="mt-3 text-base leading-relaxed text-ink-soft">
              Tell us the occasion, quantity, date, and what the award should feel like. Your
              request is saved on this browser until you choose WhatsApp or email to send it.
            </p>
          </div>
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-8">
            <div className="rounded-2xl border border-line bg-[#1b0d0f] p-4 text-[#fff8eb] sm:p-5">
              <p className="mb-4 font-mono text-xs tracking-wider text-[#f2d58e] uppercase">
                Recent bespoke commissions
              </p>
              <div className="grid grid-cols-3 gap-2.5">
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
                    className="aspect-3/4 w-full rounded-xl border border-white/15 bg-[#fbf7ef] object-cover p-1"
                  />
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#fff8eb]/70">
                Custom crystal profiles, multi-tier marble plinths, and metallic crests machined to
                your committee brief.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-cream p-4 shadow-[var(--shadow-border)] sm:p-5">
              <QuoteForm interest="Bespoke award" />
            </div>
          </div>
        </section>
      </div>

      {/* Compact mobile thumb action bar on /custom */}
      <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 lg:hidden">
        <div className="min-w-0">
          <p className="truncate font-display text-sm text-ink">{product.name}</p>
          <p className="font-mono text-xs tabular-nums text-brass-deep">
            {qty} × {kes(unitEstimate)} = {kes(totalEstimate)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="#live-proof"
            className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-line bg-cream px-3 text-xs font-medium text-ink"
          >
            <Eye className="size-3.5" aria-hidden="true" />
            Proof
          </a>
          <Button type="button" onClick={saveDesign} className="min-h-10 rounded-lg px-3.5 text-xs">
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
