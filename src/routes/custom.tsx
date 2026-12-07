import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, PenTool, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import LiveCustomizer, { type CustomizationSavedDetail } from "@/components/LiveCustomizer";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow } from "@/components/ui";
import { getBrandingMethod, getBrandingProfile, getDefaultBrandingMethod } from "@/lib/branding";
import { getProduct, lineTotal, materialLabel, unitPrice } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { applyStudioDetailToEngraving, blankEngraving, useShop } from "@/lib/store";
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
      { title: "Custom Trophy & Award Studio in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Design custom trophies and plaques in our Live Customization Studio. Place text, upload logos, choose Laser Engraved, Gold Foil Stamp or Full Color UV, and save to cart.",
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
  const [bulkNames, setBulkNames] = useState<string[]>([]);
  const [studioOpen, setStudioOpen] = useState(false);
  const addLine = useShop((s) => s.addLine);
  const brandingProfile = product ? getBrandingProfile(product) : null;
  const brandingMethod = product ? getBrandingMethod(product, engraving.brandingMethod) : undefined;

  useEffect(() => {
    const onCustomizationSaved = (event: Event) => {
      const detail = (event as CustomEvent<CustomizationSavedDetail>).detail;
      if (!detail) return;
      setEngraving((current) => applyStudioDetailToEngraving(current, detail));
      if (detail.fulfillmentPayload.bulk_names.length > 0) {
        setBulkNames(detail.fulfillmentPayload.bulk_names);
        setQty(detail.fulfillmentPayload.bulk_names.length);
      } else if (detail.quantity > 1) {
        setQty(detail.quantity);
      }
      toast.success("Studio design saved and loaded into your preview.");
    };

    window.addEventListener("customizationSaved", onCustomizationSaved);
    return () => window.removeEventListener("customizationSaved", onCustomizationSaved);
  }, []);

  if (!product) return null;

  const sizeId = product.sized ? "classic" : undefined;
  const effectiveQty = bulkNames.length > 0 ? bulkNames.length : qty;
  const singleUnit = unitPrice(product, 1, sizeId);
  const unitEstimate = unitPrice(product, effectiveQty, sizeId);
  const savingsPct =
    singleUnit > unitEstimate ? Math.round(((singleUnit - unitEstimate) / singleUnit) * 100) : 0;
  const totalEstimate = lineTotal(product, effectiveQty, sizeId, []);

  function saveDesign() {
    if (!engraving.customPreviewUrl && !engraving.lines[0].trim() && bulkNames.length === 0) {
      toast.info("Launch the Live Customization Studio to design your piece first.");
      setStudioOpen(true);
      return;
    }
    addLine({
      slug: product.slug,
      qty: effectiveQty,
      sizeId,
      engraving: {
        ...engraving,
        brandingMethod: brandingMethod?.id ?? engraving.brandingMethod,
        logoScale: engraving.logoScale ?? 1,
      },
      names: bulkNames.length > 0 ? bulkNames : engraving.lines[0] ? [engraving.lines[0]] : [],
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
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/5 px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Live Customization Studio · {bases.length} studio bases</span>
              </div>
              <h1 className="mt-3 max-w-3xl font-display text-3xl leading-[1.04] text-[#fff8eb] sm:text-5xl">
                Design directly on the award—drag, align, and approve.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
                Pick a base trophy, open our interactive studio with Lower Plate guides pre-set, add
                names, crest logos, and choose{" "}
                <strong className="text-[#f2d58e]">Laser Engraved</strong>,{" "}
                <strong className="text-[#f2d58e]">Gold Foil Stamp</strong>, or{" "}
                <strong className="text-[#f2d58e]">Full Color UV</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setStudioOpen(true)}
                className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c79a32] px-5 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
              >
                <PenTool className="size-4" aria-hidden="true" />
                Launch Live Studio
              </button>
              <a
                href="#bespoke"
                className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-white/25 bg-white/6 px-4 text-sm font-medium text-[#fff8eb] backdrop-blur-sm transition-colors hover:border-[#e5bf68]"
              >
                Bespoke brief <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="grid content-start gap-5 lg:col-span-6">
            <section
              id="step-base"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                  01
                </span>
                <div>
                  <h2 className="font-display text-2xl">Choose an award base</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    Select any piece, then customize its engraving zone inside the Live Studio.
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
                        setBulkNames([]);
                        setEngraving({
                          ...blankEngraving(),
                          brandingMethod: getDefaultBrandingMethod(base),
                        });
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
                        {materialLabel(base.material)} ·{" "}
                        {kes(unitPrice(base, 1, base.sized ? "classic" : undefined))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section
              id="step-studio"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)"
            >
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                  02
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl">Customize artwork &amp; lettering</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    Interactive Fabric canvas with <strong>Lower Plate</strong> guide, 7 fonts,
                    PNG/SVG crest upload, bulk recipient roster, and high-res export.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setStudioOpen(true)}
                      className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-medium text-cream"
                    >
                      <PenTool className="size-4" aria-hidden="true" />
                      {engraving.customPreviewUrl ? "Edit Design in Studio" : "Open Live Studio"}
                    </button>
                    {engraving.customPreviewUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEngraving(blankEngraving());
                          setBulkNames([]);
                        }}
                        className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium text-ink hover:border-brass"
                      >
                        Reset studio proof
                      </button>
                    ) : null}
                  </div>
                  {bulkNames.length > 0 ? (
                    <p className="mt-3 font-mono text-xs text-brass-deep">
                      Bulk roster attached: {bulkNames.length} recipient names
                    </p>
                  ) : null}
                </div>
              </div>
            </section>
          </div>

          <aside
            id="live-proof"
            className="scroll-mt-24 lg:sticky lg:top-24 lg:col-span-6 lg:self-start"
          >
            <section className="hero-obsidian-stage overflow-hidden rounded-3xl border border-[#e5bf68]/30 p-4 text-[#fff8eb] shadow-[0_24px_54px_rgb(20_8_10/28%)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                    Step 03 · Studio Proof Preview
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-[#fff8eb]">{product.name}</h2>
                </div>
                <span className="rounded-full border border-[#e5bf68]/35 bg-white/6 px-3 py-1 font-mono text-[11px] text-[#f2d58e]">
                  {product.cm} · {product.lead}d after proof
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/15">
                <AwardPreview
                  product={product}
                  engraving={engraving}
                  backdrop="obsidian"
                  className="aspect-square w-full sm:aspect-4/5"
                />
              </div>

              <p className="mt-3 text-sm text-[#fff8eb]/85">
                {engraving.customizationPayload?.customization_type
                  ? `${engraving.customizationPayload.customization_type} · ${engraving.customSummary ?? ""}`
                  : brandingMethod
                    ? `${brandingMethod.label} · ${brandingProfile?.surfaceLabel}`
                    : `${brandingProfile?.surfaceLabel}`}
              </p>

              <div className="mt-5 rounded-2xl border border-white/15 bg-white/6 p-4 backdrop-blur-sm">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <label className="block font-mono text-[11px] tracking-wider text-[#f2d58e] uppercase">
                      Quantity
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          disabled={bulkNames.length > 0}
                          value={effectiveQty}
                          onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                          className="min-h-11 w-24 rounded-lg border border-white/25 bg-[#16090b] px-3 font-sans text-base text-[#fff8eb] disabled:opacity-60"
                        />
                        <div className="flex gap-1">
                          {[1, 10, 25].map((presetQty) => (
                            <button
                              key={presetQty}
                              type="button"
                              disabled={bulkNames.length > 0}
                              onClick={() => setQty(presetQty)}
                              className={cn(
                                "min-h-11 rounded-lg border px-2.5 font-mono text-xs transition-colors disabled:opacity-50",
                                effectiveQty === presetQty
                                  ? "border-[#e5bf68] bg-[#c79a32] font-semibold text-[#230c0f]"
                                  : "border-white/20 bg-white/5 text-[#fff8eb]/80 hover:border-[#e5bf68]",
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
                  <span className="text-sm text-[#fff8eb]/80">Estimated total</span>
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
                  Review cart &amp; checkout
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
            <div className="rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5">
              <QuoteForm interest="Bespoke award" />
            </div>
          </div>
        </section>
      </div>

      <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 lg:hidden">
        <div className="min-w-0">
          <p className="truncate font-display text-sm text-ink">{product.name}</p>
          <p className="font-mono text-xs tabular-nums text-brass-deep">
            {effectiveQty} × {kes(unitEstimate)} = {kes(totalEstimate)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-line bg-cream px-3 text-xs font-medium text-ink"
          >
            <PenTool className="size-3.5" aria-hidden="true" />
            Studio
          </button>
          <Button type="button" onClick={saveDesign} className="min-h-10 rounded-lg px-3.5 text-xs">
            Save
          </Button>
        </div>
      </div>

      {studioOpen ? (
        <LiveCustomizer
          baseImage={product.image}
          productName={product.name}
          materialType={product.material}
          initialLines={engraving.lines}
          initialMethod={engraving.brandingMethod}
          initialBulkNames={bulkNames}
          onClose={() => setStudioOpen(false)}
        />
      ) : null}
    </div>
  );
}
