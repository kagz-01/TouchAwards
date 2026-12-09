import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import LiveCustomizer, { type CustomizationSavedDetail } from "@/components/LiveCustomizer";
import { QuoteForm } from "@/components/quote-form";
import { getDefaultBrandingMethod } from "@/lib/branding";
import { getProduct, lineTotal, unitPrice } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { canonicalUrl } from "@/lib/seo";
import { applyStudioDetailToEngraving, blankEngraving, useShop, useShopReady } from "@/lib/store";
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
          "Design custom trophies and plaques live on screen. Drag lettering, upload crests, choose Laser Engraved, Gold Foil Stamp or Full Color UV, and add straight to cart.",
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
  const [bespokeOpen, setBespokeOpen] = useState(false);
  const addLine = useShop((s) => s.addLine);
  const ready = useShopReady();
  const cartCount = useShop((s) => (ready ? s.cart.reduce((sum, l) => sum + l.qty, 0) : 0));

  if (!product) return null;

  const sizeId = product.sized ? "classic" : undefined;
  const effectiveQty = bulkNames.length > 0 ? bulkNames.length : qty;
  const singleUnit = unitPrice(product, 1, sizeId);
  const unitEstimate = unitPrice(product, effectiveQty, sizeId);
  const savingsPct =
    singleUnit > unitEstimate ? Math.round(((singleUnit - unitEstimate) / singleUnit) * 100) : 0;
  const totalEstimate = lineTotal(product, effectiveQty, sizeId, []);

  function handleStudioSave(detail: CustomizationSavedDetail) {
    const nextEngraving = applyStudioDetailToEngraving(engraving, detail);
    setEngraving(nextEngraving);

    const names = detail.fulfillmentPayload.bulk_names;
    const savedQty = names.length > 0 ? names.length : Math.max(qty, detail.quantity);
    if (names.length > 0) {
      setBulkNames(names);
      setQty(names.length);
    }

    addLine({
      slug: product.slug,
      qty: savedQty,
      sizeId,
      engraving: {
        ...nextEngraving,
        brandingMethod: detail.brandingMethodId,
        logoScale: nextEngraving.logoScale ?? 1,
      },
      names: names.length > 0 ? names : nextEngraving.lines[0] ? [nextEngraving.lines[0]] : [],
      addons: [],
    });
    toast.success(`${product.name} (${savedQty}×) added to cart.`);
  }

  return (
    <div className="mx-auto max-w-7xl px-3 pt-4 pb-16 sm:px-6">
      {/* Direct Visual Base Selector Strip */}
      <div
        role="listbox"
        aria-label="Choose trophy base"
        className="flex items-stretch gap-2 overflow-x-auto pb-2"
      >
        {bases.map((base) => {
          const selected = base.slug === product.slug;
          const baseUnit = unitPrice(base, 1, base.sized ? "classic" : undefined);
          return (
            <button
              key={base.slug}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => {
                setSlug(base.slug);
                setEngraving((curr) => ({
                  ...curr,
                  brandingMethod: getDefaultBrandingMethod(base),
                }));
              }}
              className={cn(
                "group relative flex shrink-0 items-center gap-2.5 rounded-2xl border p-2 pr-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-brass",
                selected
                  ? "border-[#c79a32] bg-[#1b0d0f] text-[#fff8eb] shadow-sm"
                  : "border-line bg-cream text-ink hover:border-brass",
              )}
            >
              <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper">
                <img
                  src={base.image}
                  alt=""
                  className="h-full w-full object-contain p-1 transition-transform duration-200 group-hover:scale-105"
                />
                {selected ? (
                  <span className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-[#c79a32] text-[#230c0f]">
                    <Check className="size-2.5" aria-hidden="true" />
                  </span>
                ) : null}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-sm font-medium">{base.name}</span>
                <span
                  className={cn(
                    "block font-mono text-[11px] tabular-nums",
                    selected ? "text-[#e5bf68]" : "text-stone",
                  )}
                >
                  {kes(baseUnit)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Interactive Studio Canvas */}
      <div className="mt-2">
        <LiveCustomizer
          mode="embedded"
          baseImage={product.image}
          productName={`${product.name} · ${product.cm}`}
          materialType={product.material}
          initialLines={engraving.lines}
          initialMethod={engraving.brandingMethod}
          initialBulkNames={bulkNames}
          primaryLabel="Add to Cart"
          onBulkNamesChange={(names) => setBulkNames(names)}
          onSaved={handleStudioSave}
          headerRight={
            cartCount > 0 ? (
              <Link
                to="/cart"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#e5bf68]/35 bg-white/6 px-3 text-xs font-semibold text-[#f2d58e] transition-colors hover:border-[#e5bf68]"
              >
                <ShoppingBag className="size-3.5" aria-hidden="true" />
                <span>Cart ({cartCount})</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null
          }
          inspectorFooter={
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    aria-label="Quantity"
                    disabled={bulkNames.length > 0}
                    value={effectiveQty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                    className="min-h-9 w-16 rounded-lg border border-white/20 bg-[#1b0d0f] px-2.5 font-mono text-xs text-[#fff8eb] disabled:opacity-60"
                  />
                  {[1, 10, 25].map((presetQty) => (
                    <button
                      key={presetQty}
                      type="button"
                      disabled={bulkNames.length > 0}
                      onClick={() => setQty(presetQty)}
                      className={cn(
                        "min-h-9 rounded-lg border px-2.5 font-mono text-[11px] transition-colors disabled:opacity-50",
                        effectiveQty === presetQty
                          ? "border-[#e5bf68] bg-[#c79a32] font-semibold text-[#230c0f]"
                          : "border-white/15 bg-white/5 text-[#fff8eb]/80 hover:border-[#e5bf68]",
                      )}
                    >
                      {presetQty}×
                    </button>
                  ))}
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] text-[#fff8eb]/70 tabular-nums">
                    {kes(unitEstimate)} / pc{savingsPct > 0 ? ` · -${savingsPct}%` : ""}
                  </p>
                  <p className="font-display text-lg font-semibold tabular-nums text-[#f2d58e]">
                    {kes(totalEstimate)}
                  </p>
                </div>
              </div>
            </div>
          }
        />
      </div>

      {/* Compact Collapsible Bespoke Drawer */}
      <section id="bespoke" className="mt-6">
        <button
          type="button"
          onClick={() => setBespokeOpen((open) => !open)}
          aria-expanded={bespokeOpen}
          className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-line bg-cream px-5 py-3 text-left transition-colors hover:border-brass"
        >
          <span className="flex items-center gap-3">
            <span className="font-display text-base text-ink sm:text-lg">
              Need a custom mold or bespoke silhouette?
            </span>
            <span className="hidden rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] text-stone uppercase sm:inline-block">
              Brief
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-stone transition-transform",
              bespokeOpen && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>

        {bespokeOpen ? (
          <div className="mt-3 grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) lg:grid-cols-2 lg:p-6">
            <div className="grid grid-cols-3 gap-2.5 self-start rounded-2xl bg-[#1b0d0f] p-3">
              {[
                "/products/AWD-064-01.webp",
                "/products/AWD-208-01.webp",
                "/products/AWD-203.webp",
              ].map((src) => (
                <img
                  key={src}
                  src={src}
                  alt="Bespoke trophy silhouette specimen"
                  loading="lazy"
                  className="aspect-3/4 w-full rounded-xl border border-white/15 bg-[#fbf7ef] object-cover p-1"
                />
              ))}
            </div>
            <QuoteForm interest="Bespoke award" />
          </div>
        ) : null}
      </section>
    </div>
  );
}
