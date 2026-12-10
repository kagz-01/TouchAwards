import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  MessageCircle,
  Minus,
  PackagePlus,
  Plus,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { BackLink } from "@/components/ui";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import LiveCustomizer, { type CustomizationSavedDetail } from "@/components/LiveCustomizer";
import { QuoteForm } from "@/components/quote-form";
import { buildBulkWhatsAppMessage, waLink } from "@/lib/brand";
import { getBrandingMethod, getBrandingProfile, getDefaultBrandingMethod } from "@/lib/branding";
import {
  ADDONS,
  SIZES,
  TYPES,
  getProduct,
  lineTotal,
  materialLabel,
  typeLabel,
  unitPrice,
  type AddonId,
  type Product,
} from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { canonicalUrl } from "@/lib/seo";
import { applyStudioDetailToEngraving, blankEngraving, useShop, useShopReady } from "@/lib/store";
import { trackTelemetryEvent } from "@/lib/telemetry";
import { cn, kes } from "@/lib/utils";

export const Route = createFileRoute("/custom")({
  validateSearch: (raw: Record<string, unknown>): { slug?: string } => ({
    slug: typeof raw.slug === "string" && raw.slug.trim() ? raw.slug.trim() : undefined,
  }),
  component: CustomPage,
  head: () => ({
    meta: [
      { title: "Custom Trophy & Award Studio in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Select any trophy, plaque, flag, medal or lapel pin from our Nairobi catalog, customise every specification, preview engraving live, and add straight to cart.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/custom") }],
  }),
});

function CustomPage() {
  const { products } = useCatalog();
  const { slug: requestedSlug } = Route.useSearch();
  const navigate = useNavigate({ from: "/custom" });

  const requestedProduct = requestedSlug ? getProduct(requestedSlug, products) : undefined;
  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => requestedProduct?.slug ?? products[0]?.slug ?? "",
  );
  const [view, setView] = useState<"pick" | "studio">(() => (requestedProduct ? "studio" : "pick"));

  // Picker filters
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [pickSearchOpen, setPickSearchOpen] = useState(false);

  // Specification state for the chosen product
  const product: Product | undefined =
    getProduct(selectedSlug, products) ?? requestedProduct ?? products[0];
  const [sizeId, setSizeId] = useState<string>("classic");
  const [addons, setAddons] = useState<AddonId[]>([]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [bulkNames, setBulkNames] = useState<string[]>([]);
  const [engraving, setEngraving] = useState(blankEngraving);
  const [bespokeOpen, setBespokeOpen] = useState(false);

  const addLine = useShop((s) => s.addLine);
  const ready = useShopReady();
  const cartCount = useShop((s) => (ready ? s.cart.reduce((sum, l) => sum + l.qty, 0) : 0));

  useEffect(() => {
    if (!requestedSlug) return;
    const match = getProduct(requestedSlug, products);
    if (match) {
      setSelectedSlug(match.slug);
      setView("studio");
      setPhotoIdx(0);
    }
  }, [requestedSlug, products]);

  const availableTypes = useMemo(
    () =>
      TYPES.map((t) => ({
        ...t,
        count: products.filter((p) => p.type === t.id).length,
      })).filter((t) => t.count > 0),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (q) {
        const hay =
          `${item.name} ${item.sku} ${materialLabel(item.material)} ${typeLabel(item.type)} ${item.ideal}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, typeFilter]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl text-ink">Custom studio catalog is loading.</h1>
        <Link to="/shop" className="mt-4 inline-block text-brass-deep underline">
          Browse shop awards
        </Link>
      </div>
    );
  }

  const gallery = product.gallery.length ? product.gallery : [product.image];
  const displayPhoto = gallery[Math.min(photoIdx, gallery.length - 1)] ?? product.image;
  const effectiveSizeId = product.sized ? sizeId : undefined;
  const effectiveQty = bulkNames.length > 0 ? bulkNames.length : qty;
  const singleUnit = unitPrice(product, 1, effectiveSizeId);
  const unitEstimate = unitPrice(product, effectiveQty, effectiveSizeId);
  const savingsPct =
    singleUnit > unitEstimate ? Math.round(((singleUnit - unitEstimate) / singleUnit) * 100) : 0;
  const totalEstimate = lineTotal(product, effectiveQty, effectiveSizeId, addons);

  const activeMethodId = engraving.brandingMethod ?? getDefaultBrandingMethod(product);
  const activeMethodMeta = getBrandingMethod(product, activeMethodId);
  const brandingProfile = getBrandingProfile(product);
  const activeSizeLabel = effectiveSizeId
    ? SIZES.find((s) => s.id === effectiveSizeId)?.label
    : undefined;

  function chooseProduct(next: Product, openStudio = true) {
    setSelectedSlug(next.slug);
    setPhotoIdx(0);
    setSizeId("classic");
    setEngraving((curr) => ({
      ...curr,
      brandingMethod: getDefaultBrandingMethod(next),
    }));
    setSwitcherOpen(false);
    if (openStudio) {
      setView("studio");
      void navigate({ search: { slug: next.slug }, replace: true });
    }
  }

  function toggleAddon(addonId: AddonId) {
    setAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId],
    );
  }

  function handleStudioSave(detail: CustomizationSavedDetail) {
    if (!product) return;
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
      sizeId: effectiveSizeId,
      engraving: {
        ...nextEngraving,
        brandingMethod: detail.brandingMethodId,
        logoScale: nextEngraving.logoScale ?? 1,
      },
      names: names.length > 0 ? names : nextEngraving.lines[0] ? [nextEngraving.lines[0]] : [],
      addons,
    });
    toast.success(`${product.name} (${savedQty}×) added to cart.`, {
      action: {
        label: "View cart",
        onClick: () => void navigate({ to: "/cart" }),
      },
    });
  }

  const studioWhatsAppHref = waLink(
    buildBulkWhatsAppMessage({
      productName: product.name,
      sku: product.sku,
      qty: effectiveQty,
      sizeLabel: activeSizeLabel,
      methodLabel: activeMethodMeta?.label ?? "Laser Engraved",
      sharedLine: engraving.lines[1] || engraving.lines[0] || undefined,
      subtitleLine: product.lines === 3 ? engraving.lines[2] || undefined : undefined,
      wordingMode: bulkNames.length > 0 ? "roster" : "shared",
      names: bulkNames,
      studioDesignReady: Boolean(engraving.customPreviewUrl),
      unitKes: kes(unitEstimate),
      totalKes: kes(totalEstimate),
      savingsPct,
      productUrl: canonicalUrl(`/shop/${product.slug}`),
    }),
  );

  const specsTabContent = (
    <div className="space-y-5">
      {/* 1. Piece Specs Summary */}
      <div className="rounded-2xl border border-white/12 bg-[#12080a] p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] tracking-wider text-[#e5bf68] uppercase">
              {typeLabel(product.type)} · {materialLabel(product.material)}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#fff8eb]">
              SKU {product.sku} · {product.cm} · Ready ~{product.lead}d
            </p>
          </div>
          <span className="shrink-0 rounded-lg border border-white/12 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#f2d58e]">
            {product.lines} lines
          </span>
        </div>
        {brandingProfile.methods.length > 0 ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[#fff8eb]/70">
            Recommended finishes: {brandingProfile.methods.map((m) => m.label).join(", ")}.
          </p>
        ) : null}
      </div>

      {/* 2. Size / Height Tier Selector */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs font-bold text-[#fff8eb]">
            <Ruler className="size-3.5 text-[#e5bf68]" />
            <span>Size &amp; Height Specification</span>
          </label>
          {!product.sized ? (
            <span className="font-mono text-[10px] text-[#fff8eb]/60">Single calibrated size</span>
          ) : null}
        </div>

        {product.sized ? (
          <div className="grid grid-cols-3 gap-2">
            {SIZES.map((sz) => {
              const szUnit = unitPrice(product, effectiveQty, sz.id);
              const active = sizeId === sz.id;
              return (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => setSizeId(sz.id)}
                  className={cn(
                    "min-h-14 rounded-xl border p-2.5 text-left transition-all",
                    active
                      ? "border-[#c79a32] bg-[#712125]/45 text-[#fff8eb] shadow-xs"
                      : "border-white/12 bg-[#12080a] text-[#fff8eb]/80 hover:border-white/30",
                  )}
                >
                  <span className="block text-xs font-bold">{sz.label}</span>
                  <span className="mt-0.5 block text-[10px] text-[#fff8eb]/65">{sz.note}</span>
                  <span className="mt-1 block font-mono text-[11px] font-semibold text-[#e5bf68] tabular-nums">
                    {kes(szUnit)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-white/12 bg-[#12080a] px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-[#fff8eb]">Standard Size ({product.cm})</span>
            <span className="font-mono font-bold text-[#e5bf68] tabular-nums">
              {kes(unitEstimate)}
            </span>
          </div>
        )}
      </div>

      {/* 3. Photo Angle Selector (when piece has multiple views) */}
      {gallery.length > 1 ? (
        <div>
          <label className="mb-2 block text-xs font-bold text-[#fff8eb]">
            Canvas Reference Angle
          </label>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {gallery.map((src, idx) => (
              <button
                key={src}
                type="button"
                onClick={() => setPhotoIdx(idx)}
                className={cn(
                  "size-14 shrink-0 overflow-hidden rounded-xl border bg-[#fbf7ef] p-1 transition-all",
                  photoIdx === idx
                    ? "border-[#e5bf68] ring-2 ring-[#e5bf68]/60"
                    : "border-white/15 opacity-75 hover:opacity-100",
                )}
              >
                <img
                  src={src}
                  alt={`${product.name} angle ${idx + 1}`}
                  className="h-full w-full object-contain"
                />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* 4. Presentation Add-ons */}
      <div>
        <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#fff8eb]">
          <PackagePlus className="size-3.5 text-[#e5bf68]" />
          <span>Presentation &amp; Packaging Add-ons</span>
        </label>
        <div className="space-y-2">
          {ADDONS.map((addon) => {
            const active = addons.includes(addon.id);
            const recommendedForMedal = addon.id === "ribbon" && product.type === "medals";
            return (
              <button
                key={addon.id}
                type="button"
                onClick={() => toggleAddon(addon.id)}
                className={cn(
                  "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all",
                  active
                    ? "border-[#c79a32] bg-[#712125]/35 text-[#fff8eb]"
                    : "border-white/12 bg-[#12080a] text-[#fff8eb]/80 hover:border-white/25",
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">{addon.label}</span>
                    {recommendedForMedal ? (
                      <span className="rounded-full bg-[#c79a32]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#f2d58e]">
                        Medal Fit
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#fff8eb]/60">{addon.detail}</p>
                </div>
                <span className="shrink-0 font-mono text-xs font-bold text-[#e5bf68] tabular-nums">
                  +{kes(addon.price)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. WhatsApp Artwork Handoff */}
      <a
        href={studioWhatsAppHref}
        target="_blank"
        rel="noreferrer"
        onClick={() =>
          trackTelemetryEvent({
            eventType: "whatsapp_click",
            path: "/custom",
            productSlug: product.slug,
            meta: { qty: effectiveQty, totalKes: totalEstimate },
          })
        }
        className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-100 no-underline transition-colors hover:border-emerald-300 hover:bg-emerald-500/20"
      >
        <span className="flex items-center gap-2">
          <MessageCircle className="size-4 shrink-0 text-emerald-300" />
          <span>Share Artwork / Logo on WhatsApp</span>
        </span>
        <ArrowRight className="size-3.5 shrink-0 text-emerald-300" />
      </a>
    </div>
  );

  return (
    <div className="min-h-screen pb-16">
      {/* Page Title Band */}
      <div className="border-b border-line/40 bg-paper/60 px-3 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-brass-deep uppercase">
              Custom Studio · {products.length} Customisable Pieces
            </p>
            <h1 className="truncate font-display text-xl font-semibold text-ink sm:text-2xl">
              {view === "pick" ? "Select what to customise" : `Customising: ${product.name}`}
            </h1>
          </div>
          <BackLink to="/shop" label="Shop" className="min-h-9 shrink-0 px-3 text-xs" />
        </div>
      </div>

      {/* Sticky Studio Navigation + Quick Filter Strip */}
      <div className="surface-bar sticky top-[var(--site-header-height,56px)] z-30 border-b border-line/65 px-3 py-2 backdrop-blur-md sm:px-6">
        <div className="mx-auto max-w-7xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              {view === "studio" ? (
                <button
                  type="button"
                  onClick={() => setView("pick")}
                  aria-label="Back to piece picker"
                  className="surface-card inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-line/75 px-3 text-xs font-semibold text-ink transition-colors hover:border-brass"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>Pieces</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setView("pick")}
                className={cn(
                  "min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors sm:px-3.5",
                  view === "pick"
                    ? "border-ink bg-ink text-cream"
                    : "surface-card border-line/75 text-ink hover:border-brass",
                )}
              >
                1. Pick Piece ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setView("studio")}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors sm:px-3.5",
                  view === "studio"
                    ? "border-ink bg-ink text-cream"
                    : "surface-card border-line/75 text-ink hover:border-brass",
                )}
              >
                <Sparkles className="size-3.5" />
                2. Live Studio
              </button>
            </div>

            {view === "pick" ? (
              <button
                type="button"
                onClick={() => setPickSearchOpen((v) => !v)}
                aria-expanded={pickSearchOpen}
                aria-label={pickSearchOpen ? "Close search bar" : "Search customisable pieces"}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors",
                  pickSearchOpen || searchQuery
                    ? "border-brass bg-paper-deep text-ink"
                    : "surface-card border-line/75 text-ink hover:border-brass",
                )}
              >
                {pickSearchOpen ? (
                  <X className="size-3.5" aria-hidden="true" />
                ) : (
                  <Search className="size-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {pickSearchOpen ? "Hide search" : "Search"}
                </span>
              </button>
            ) : (
              <Link
                to="/shop/$slug"
                params={{ slug: product.slug }}
                aria-label="Exit studio to product details"
                className="surface-card inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-line/75 px-3 text-xs font-medium text-ink-soft no-underline transition-colors hover:border-brass hover:text-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exit Studio</span>
              </Link>
            )}
          </div>

          {view === "pick" && pickSearchOpen ? (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search trophy, plaque, flag, medal, lapel pin, crystal or SKU..."
                className="surface-soft min-h-10 w-full rounded-xl border border-line/75 pr-9 pl-10 text-base text-ink outline-none focus:border-brass sm:text-sm"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-stone hover:text-ink"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
          ) : null}

          {view === "pick" ? (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={cn(
                  "min-h-8 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors",
                  typeFilter === "all"
                    ? "border-ink bg-ink text-cream"
                    : "surface-soft border-line/75 text-ink hover:border-brass",
                )}
              >
                All Pieces ({products.length})
              </button>
              {availableTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setTypeFilter(type.id)}
                  className={cn(
                    "min-h-8 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors",
                    typeFilter === type.id
                      ? "border-ink bg-ink text-cream"
                      : "surface-soft border-line/75 text-ink hover:border-brass",
                  )}
                >
                  {type.label} ({type.count})
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-3 pt-4 sm:px-6">
        {view === "pick" ? (
          <div>
            {/* Inline Full Search Bar at top of grid for first-glance discoverability */}
            <div className="surface-card mb-4 rounded-2xl border border-line/65 p-3 shadow-2xs sm:p-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search trophy, plaque, flag, medal, lapel pin, crystal or SKU..."
                  className="surface-soft min-h-11 w-full rounded-xl border border-line/75 pr-10 pl-10 text-base text-ink outline-none focus:border-brass sm:text-sm"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear piece search"
                    className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-stone hover:text-ink"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Visual Piece Picker Grid */}
            {filteredProducts.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
                {filteredProducts.map((item) => {
                  const selected = item.slug === product.slug;
                  const startingPrice = unitPrice(item, 1, item.sized ? "classic" : undefined);
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => chooseProduct(item, true)}
                      className={cn(
                        "group surface-card flex flex-col overflow-hidden rounded-2xl border text-left transition-all hover:border-brass hover:shadow-md",
                        selected ? "border-[#c79a32] ring-2 ring-[#c79a32]/40" : "border-line/70",
                      )}
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-[#f7f3ec]">
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="relative z-0 h-full w-full object-contain p-3 text-transparent transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute top-2 left-2 z-10 rounded-full bg-[#1b0d0f]/85 px-2 py-0.5 font-mono text-[10px] font-medium text-[#fff8eb] shadow-2xs">
                          ~{item.lead}d
                        </span>
                        {selected ? (
                          <span className="absolute top-2 right-2 z-10 grid size-6 place-items-center rounded-full bg-[#c79a32] text-[#230c0f] shadow-2xs">
                            <Check className="size-3.5" />
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <div>
                          <p className="font-mono text-[10px] text-brass-deep uppercase">
                            {typeLabel(item.type)} · {materialLabel(item.material)}
                          </p>
                          <h2 className="mt-0.5 line-clamp-2 font-display text-sm font-semibold text-ink sm:text-base">
                            {item.name}
                          </h2>
                          <p className="mt-0.5 text-[11px] text-stone">
                            {item.cm}
                            {item.sized ? " · 3 sizes" : ""}
                          </p>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between border-t border-line/45 pt-2">
                          <span className="font-mono text-xs font-bold text-ink tabular-nums sm:text-sm">
                            {kes(startingPrice)}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#c79a32]/20 px-2.5 py-1 text-[11px] font-bold text-brass-deep group-hover:bg-[#c79a32] group-hover:text-[#230c0f]">
                            Customise
                            <ArrowRight className="size-3" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="surface-card mt-6 rounded-2xl border border-line/70 p-8 text-center">
                <p className="font-display text-lg font-medium text-ink">
                  No pieces matched “{searchQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("all");
                  }}
                  className="mt-3 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-cream"
                >
                  Show all {products.length} pieces
                </button>
              </div>
            )}

            {/* Collapsible Bespoke Fabrication Drawer */}
            <section id="bespoke" className="mt-8">
              <button
                type="button"
                onClick={() => setBespokeOpen((open) => !open)}
                aria-expanded={bespokeOpen}
                className="surface-card flex min-h-12 w-full items-center justify-between rounded-2xl border border-line px-5 py-3 text-left transition-colors hover:border-brass"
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
                <div className="surface-card mt-3 grid gap-4 rounded-2xl border border-line p-4 shadow-(--shadow-border) lg:grid-cols-2 lg:p-6">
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
        ) : (
          /* STEP 2: INLINE MOBILE-FRIENDLY LIVE STUDIO + SPECS */
          <div>
            <LiveCustomizer
              mode="embedded"
              baseImage={displayPhoto}
              baseImages={gallery}
              activeBaseIndex={photoIdx}
              onSelectBaseIndex={setPhotoIdx}
              productName={`${product.name} · ${product.cm}`}
              materialType={product.material}
              defaultPlate={product.plate}
              initialLines={engraving.lines}
              initialMethod={activeMethodId}
              initialBulkNames={bulkNames}
              primaryLabel="Add to Cart"
              defaultTab="specs"
              specsTabContent={specsTabContent}
              onChangePiece={() => setSwitcherOpen(true)}
              onBulkNamesChange={(names) => setBulkNames(names)}
              onSaved={handleStudioSave}
              headerRight={
                cartCount > 0 ? (
                  <Link
                    to="/cart"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#e5bf68]/35 bg-white/6 px-2.5 text-xs font-semibold text-[#f2d58e] no-underline transition-colors hover:border-[#e5bf68]"
                  >
                    <ShoppingBag className="size-3.5" aria-hidden="true" />
                    <span>Cart ({cartCount})</span>
                    <ArrowRight className="hidden size-3.5 sm:inline" aria-hidden="true" />
                  </Link>
                ) : null
              }
              inspectorFooter={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={bulkNames.length > 0 || effectiveQty <= 1}
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="grid size-9 place-items-center rounded-lg border border-white/15 bg-[#1b0d0f] text-[#fff8eb] disabled:opacity-45"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      aria-label="Quantity"
                      disabled={bulkNames.length > 0}
                      value={effectiveQty}
                      onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                      className="min-h-9 w-14 rounded-lg border border-white/20 bg-[#1b0d0f] text-center font-mono text-xs font-bold text-[#fff8eb] disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={bulkNames.length > 0}
                      onClick={() => setQty((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="grid size-9 place-items-center rounded-lg border border-white/15 bg-[#1b0d0f] text-[#fff8eb] disabled:opacity-45"
                    >
                      <Plus className="size-3.5" />
                    </button>
                    {[5, 10, 25].map((presetQty) => (
                      <button
                        key={presetQty}
                        type="button"
                        disabled={bulkNames.length > 0}
                        onClick={() => setQty(presetQty)}
                        className={cn(
                          "hidden min-h-9 rounded-lg border px-2 font-mono text-[11px] transition-colors disabled:opacity-50 sm:inline-flex sm:items-center",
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
                      {kes(unitEstimate)}/pc
                      {addons.length > 0 ? ` + ${addons.length} add-on` : ""}
                      {savingsPct > 0 ? ` · -${savingsPct}%` : ""}
                    </p>
                    <p className="font-display text-lg font-semibold text-[#f2d58e] tabular-nums">
                      {kes(totalEstimate)}
                    </p>
                  </div>
                </div>
              }
            />
          </div>
        )}
      </div>

      {/* Instant In-Studio Piece Switcher Modal (Keeps Text & Logo Layers Intact!) */}
      {switcherOpen ? (
        <div
          className="fixed inset-0 z-210 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Switch award or piece"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSwitcherOpen(false);
          }}
        >
          <div className="surface-card flex max-h-[85svh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line/65 shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-line/60 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
                  Switch Piece ({products.length})
                </h2>
                <p className="text-xs text-stone">
                  Your text &amp; logo stay on canvas while previewing different awards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwitcherOpen(false)}
                aria-label="Close piece switcher"
                className="rounded-xl p-2 text-stone hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 border-b border-line/50 px-4 py-3 sm:px-5">
              <div className="relative min-w-40 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search award, flag, pin or SKU..."
                  className="surface-soft min-h-10 w-full rounded-xl border border-line/75 pr-3 pl-9 text-base text-ink outline-none focus:border-brass sm:text-sm"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="surface-soft min-h-10 rounded-xl border border-line/75 px-3 text-xs font-medium text-ink"
              >
                <option value="all">All Categories</option>
                {availableTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
              <div className="grid auto-rows-max content-start grid-cols-2 gap-3 sm:grid-cols-3">
                {filteredProducts.map((item) => {
                  const isSelected = item.slug === product.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => chooseProduct(item, true)}
                      className={cn(
                        "surface-soft flex flex-col overflow-hidden rounded-2xl border text-left transition-all hover:border-brass",
                        isSelected ? "border-[#c79a32] ring-2 ring-[#c79a32]/45" : "border-line/70",
                      )}
                    >
                      <div className="aspect-square w-full shrink-0 bg-white">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-contain p-2"
                        />
                      </div>
                      <div className="min-w-0 p-2.5 sm:p-3">
                        <p className="line-clamp-2 font-display text-xs font-semibold text-ink sm:text-sm">
                          {item.name}
                        </p>
                        <p className="mt-1 font-mono text-xs font-bold text-brass-deep tabular-nums">
                          {kes(unitPrice(item, 1, item.sized ? "classic" : undefined))}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
