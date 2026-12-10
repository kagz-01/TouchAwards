import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  MessageCircle,
  Minus,
  PackageCheck,
  PenTool,
  Plus,
  Search,
  ShoppingBag,
  Store,
  TrendingDown,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import LiveCustomizer, { type CustomizationSavedDetail } from "@/components/LiveCustomizer";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { TextArea, BackLink } from "@/components/ui";
import { BRAND, buildBulkWhatsAppMessage, waLink } from "@/lib/brand";
import { getBrandingMethod, getBrandingProfile } from "@/lib/branding";
import {
  QTY_BREAKS,
  SIZES,
  TYPES,
  getProduct,
  materialLabel,
  typeLabel,
  unitPrice,
  type FontId,
} from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { applyStudioDetailToEngraving, blankEngraving, useShop, type Engraving } from "@/lib/store";
import { canonicalUrl } from "@/lib/seo";
import { trackTelemetryEvent } from "@/lib/telemetry";
import { cn, kes } from "@/lib/utils";

export const Route = createFileRoute("/bulk")({
  validateSearch: (raw: Record<string, unknown>): { slug?: string; step?: string } => {
    const rawStep =
      typeof raw.step === "number"
        ? String(raw.step)
        : typeof raw.step === "string"
          ? raw.step.trim()
          : "";
    return {
      slug: typeof raw.slug === "string" && raw.slug.trim() ? raw.slug.trim() : undefined,
      step: rawStep || undefined,
    };
  },
  component: BulkPage,
  head: () => ({
    meta: [
      { title: "Bulk Trophies & Awards Quotes in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Configure bulk trophy and plaque orders with volume pricing, logo branding, individual recipient names, or formal LPO quotes.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/bulk") }],
  }),
});

type WizardStep = 1 | 2 | 3 | 4;

const MAX_BULK_NAMES = 500;
const MAX_NAME_LENGTH = 24;

const STEPS: { id: WizardStep; short: string; label: string }[] = [
  { id: 1, short: "01", label: "Select Award" },
  { id: 2, short: "02", label: "Quantity & Size" },
  { id: 3, short: "03", label: "Logos & Names" },
  { id: 4, short: "04", label: "Order or Quote" },
];

const SAMPLE_ROSTER = [
  "Amina Hassan",
  "Brian Ochieng",
  "Wanjiku Njeri",
  "David Kiprop",
  "Faith Muthoni",
  "Samuel Mutua",
  "Grace Atieno",
  "Kevin Kamau",
  "Zainab Mohamed",
  "Peter Njoroge",
  "Lydia Chebet",
  "Victor Mwangi",
].join("\n");

function parseNames(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/\t|,/)[0]?.trim() ?? "")
    .filter(Boolean);
}

function BulkPage() {
  const { products, packs } = useCatalog();
  const { slug: requestedSlug, step: requestedStep } = Route.useSearch();
  const navigate = useNavigate();
  const addLine = useShop((s) => s.addLine);

  const initialStep: WizardStep =
    requestedStep === "2" ? 2 : requestedStep === "3" ? 3 : requestedStep === "4" ? 4 : 1;

  const [step, setStep] = useState<WizardStep>(initialStep);
  const [slug, setSlug] = useState(
    () => (requestedSlug && getProduct(requestedSlug, products)?.slug) || products[0]?.slug || "",
  );
  const product = getProduct(slug, products) ?? products[0];

  // Sync incoming search params when returning from /shop?bulkPick=1
  useEffect(() => {
    if (requestedSlug) {
      const matched = getProduct(requestedSlug, products);
      if (matched) setSlug(matched.slug);
    }
    if (requestedStep === "2") setStep(2);
    else if (requestedStep === "3") setStep(3);
    else if (requestedStep === "4") setStep(4);
  }, [requestedSlug, requestedStep, products]);

  // Step 2 state
  const [qty, setQty] = useState(10);
  const [sizeId, setSizeId] = useState("classic");

  // Step 3 state
  const [wordingMode, setWordingMode] = useState<"shared" | "roster">("shared");
  const [namesText, setNamesText] = useState("");
  const [line2, setLine2] = useState("Excellence Award");
  const [line3, setLine3] = useState(String(new Date().getFullYear()));
  const [font, setFont] = useState<FontId>("classic");
  const [engraving, setEngraving] = useState<Engraving>(() => blankEngraving());
  const [previewIdx, setPreviewIdx] = useState(0);

  // Modals / Drawers
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerType, setPickerType] = useState("all");
  const [studioOpen, setStudioOpen] = useState(false);
  const [quoteMode, setQuoteMode] = useState(false);
  const [packsOpen, setPacksOpen] = useState(false);
  const [procurementOpen, setProcurementOpen] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const names = useMemo(
    () => (wordingMode === "roster" ? parseNames(namesText) : []),
    [wordingMode, namesText],
  );

  // Listen for LiveCustomizer saves
  useEffect(() => {
    const onCustomizationSaved = (event: Event) => {
      const detail = (event as CustomEvent<CustomizationSavedDetail>).detail;
      if (!detail) return;
      setEngraving((current) => applyStudioDetailToEngraving(current, detail));
      if (detail.fulfillmentPayload.bulk_names.length > 0) {
        setWordingMode("roster");
        setNamesText(detail.fulfillmentPayload.bulk_names.join("\n"));
        setQty(detail.fulfillmentPayload.bulk_names.length);
      } else if (detail.quantity > 1) {
        setQty(detail.quantity);
      }
      setAddedToCart(false);
      toast.success("Custom logo & engraving design applied to your bulk run.");
    };

    window.addEventListener("customizationSaved", onCustomizationSaved);
    return () => window.removeEventListener("customizationSaved", onCustomizationSaved);
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (pickerType !== "all" && item.type !== pickerType) return false;
      if (q) {
        const hay =
          `${item.name} ${item.sku} ${item.material} ${typeLabel(item.type)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, pickerQuery, pickerType]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">Bulk awards are being updated.</h1>
        <Link to="/shop" className="mt-4 inline-block text-brass-deep underline">
          Browse available awards
        </Link>
      </div>
    );
  }

  const effectiveSizeId = product.sized ? sizeId : undefined;
  const orderQty = wordingMode === "roster" && names.length > 0 ? names.length : qty;
  const longNames = names.filter((name) => name.length > MAX_NAME_LENGTH);
  const tooManyNames = names.length > MAX_BULK_NAMES;
  const canProceedOrder =
    orderQty >= 1 &&
    !tooManyNames &&
    longNames.length === 0 &&
    (wordingMode === "shared" || names.length > 0);

  const singleUnit = unitPrice(product, 1, effectiveSizeId);
  const unit = unitPrice(product, orderQty, effectiveSizeId);
  const total = unit * orderQty;
  const savingsPct = singleUnit > unit ? Math.round(((singleUnit - unit) / singleUnit) * 100) : 0;

  const currentBreak = [...QTY_BREAKS].reverse().find((tier) => orderQty >= tier) ?? 1;
  const nextBreak = QTY_BREAKS.find((tier) => tier > orderQty);
  const nextBreakUnit = nextBreak ? unitPrice(product, nextBreak, effectiveSizeId) : undefined;
  const nextBreakSavingsPct =
    nextBreakUnit != null && singleUnit > nextBreakUnit
      ? Math.round(((singleUnit - nextBreakUnit) / singleUnit) * 100)
      : 0;

  const rawMethods = getBrandingProfile(product).methods;
  const brandingMethods =
    rawMethods.length > 0
      ? rawMethods
      : [
          {
            id: "laser-etch" as const,
            label: "Laser Engraved",
            detail: "Frosted precision etch directly on face or plate",
            treatment: "frosted" as const,
          },
          {
            id: "laser-mark" as const,
            label: "Gold Foil Stamp",
            detail: "Brushed brass nameplate or metallic foil stamp",
            treatment: "marked" as const,
          },
          {
            id: "uv-print" as const,
            label: "Full Color UV",
            detail: "Full-colour crest & vivid corporate logo print",
            treatment: "color" as const,
          },
        ];
  const activeMethod =
    brandingMethods.find((method) => method.id === engraving.brandingMethod) ??
    getBrandingMethod(product, engraving.brandingMethod) ??
    brandingMethods[0];
  const activePreviewName = names.length
    ? names[Math.min(previewIdx, names.length - 1)]
    : undefined;

  const previewEngraving: Engraving = {
    ...engraving,
    lines: [activePreviewName ?? "", line2, product.lines === 3 ? line3 : ""],
    font,
    brandingMethod: activeMethod?.id,
  };

  const quoteContext = [
    `Award: ${product.name} (${product.sku})`,
    `Quantity: ${orderQty} pcs${product.sized ? ` · Size: ${sizeId}` : ""}`,
    `Branding method: ${activeMethod?.label ?? "Laser Engraved"}`,
    `Shared ceremony text: ${line2.trim() || "None"}`,
    ...(product.lines === 3 ? [`Subtitle / Year: ${line3.trim() || "None"}`] : []),
    `Custom artwork / logo: ${engraving.customPreviewUrl ? "Designed in Live Studio" : "To confirm with proof"}`,
    `Recipient roster: ${wordingMode === "roster" && names.length ? `${names.length} individual names` : "Uniform logo & text across all units"}`,
    `Estimated run total: ${kes(total)} (${kes(unit)}/each)`,
  ].join("\n");

  const activeSizeLabel = effectiveSizeId
    ? SIZES.find((s) => s.id === effectiveSizeId)?.label
    : undefined;

  const bulkWhatsAppHref = waLink(
    buildBulkWhatsAppMessage({
      productName: product.name,
      sku: product.sku,
      qty: orderQty,
      sizeLabel: activeSizeLabel,
      methodLabel: activeMethod?.label ?? "Laser Engraved",
      sharedLine: line2,
      subtitleLine: product.lines === 3 ? line3 : undefined,
      wordingMode,
      names,
      studioDesignReady: Boolean(engraving.customPreviewUrl),
      unitKes: kes(unit),
      totalKes: kes(total),
      savingsPct,
      productUrl: canonicalUrl(`/shop/${product.slug}`),
    }),
  );

  function handleBulkWhatsAppClick() {
    trackTelemetryEvent({
      eventType: "whatsapp_click",
      path: "/bulk",
      productSlug: product.slug,
      meta: { qty: orderQty, totalKes: total },
    });
  }

  function handleAddBulkToCart() {
    if (!canProceedOrder) {
      toast.error(
        wordingMode === "roster" && names.length === 0
          ? "Paste recipient names or switch to shared uniform wording."
          : "Check recipient name lengths (max 24 characters each).",
      );
      return;
    }
    addLine({
      slug: product.slug,
      qty: orderQty,
      sizeId: effectiveSizeId,
      engraving: {
        ...engraving,
        lines: [names[0] ?? "", line2, product.lines === 3 ? line3 : ""],
        font,
        brandingMethod: activeMethod?.id ?? engraving.brandingMethod,
      },
      names,
      addons: [],
    });
    setAddedToCart(true);
    toast.success(`${orderQty} × ${product.name} added to cart.`, {
      action: {
        label: "Review cart",
        onClick: () => void navigate({ to: "/cart" }),
      },
    });
  }

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      {/* Compact Header Band */}
      <div className="border-b border-line/40 bg-paper/60">
        <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center gap-2">
                <BackLink to="/shop" label="Shop" className="min-h-9 px-3 text-xs" />
                <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-brass-deep uppercase">
                  5 to 500+ pcs
                </p>
              </div>
              <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                Bulk Awards Builder
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPacksOpen(true)}
                className="surface-card inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line/75 px-3 text-xs font-semibold text-ink transition-colors hover:border-brass"
              >
                <PackageCheck className="size-3.5 text-brass-deep" />
                Matched Packs ({packs.length})
              </button>
              <button
                type="button"
                onClick={() => setProcurementOpen(true)}
                className="surface-card inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line/75 px-3 text-xs font-semibold text-ink transition-colors hover:border-brass"
              >
                <Building2 className="size-3.5 text-stone" />
                LPO &amp; KRA Terms
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(4);
                  setQuoteMode(true);
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-xs font-semibold text-cream transition-colors hover:bg-ink-soft"
              >
                <FileText className="size-3.5" />
                Request Quote
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Down-Scroll 4-Step Progress & Live Total Strip */}
      <div className="surface-bar sticky top-[var(--site-header-height,56px)] z-30 border-b border-line/65 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-6">
          <div className="flex items-center justify-between gap-2 pb-2 lg:hidden">
            <div className="flex items-center gap-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
                  className="surface-card inline-flex min-h-8 items-center gap-1 rounded-full border border-line px-2.5 text-xs font-semibold text-ink hover:border-brass"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  Back
                </button>
              ) : null}
              <span className="font-mono text-[11px] font-semibold text-stone">
                Step 0{step}/04 · {orderQty} pcs
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-brass-deep tabular-nums">
                {kes(total)}
              </span>
              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : s === 2 ? 3 : 4))}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#c79a32] px-3 text-xs font-bold text-[#230c0f]"
                >
                  Next <ArrowRight className="size-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <nav
            aria-label="Bulk order steps"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2"
          >
            {STEPS.map((item) => {
              const isCurrent = step === item.id;
              const isPast = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setStep(item.id);
                    if (item.id !== 4) setQuoteMode(false);
                  }}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors duration-150 sm:min-h-11 sm:gap-2.5 sm:px-3 sm:text-sm",
                    isCurrent
                      ? "border-ink bg-ink text-cream shadow-xs"
                      : isPast
                        ? "surface-soft border-brass/50 text-ink hover:border-brass"
                        : "surface-card border-line/70 text-stone hover:border-brass hover:text-ink",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px] sm:size-6 sm:text-[11px]",
                      isCurrent
                        ? "bg-[#c79a32] font-bold text-[#230c0f]"
                        : isPast
                          ? "bg-emerald-600 text-white"
                          : "border border-line/80 text-stone",
                    )}
                  >
                    {isPast ? <Check className="size-3" /> : item.short}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Compact 2-Column Workspace */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Active Step Panel */}
          <div className="lg:col-span-7">
            {/* STEP 1: SELECT AWARD */}
            {step === 1 ? (
              <section className="surface-card rounded-3xl border border-line/65 p-5 shadow-2xs sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
                      Step 01 · Choose your silhouette
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                      Selected award for bulk run
                    </h2>
                  </div>
                  <span className="rounded-full border border-line/70 px-2.5 py-1 font-mono text-xs text-stone">
                    SKU {product.sku}
                  </span>
                </div>

                {/* Selected Award Card */}
                <div className="surface-soft mt-5 flex flex-col gap-4 rounded-2xl border border-line/65 p-4 sm:flex-row sm:items-center">
                  <div className="size-28 shrink-0 overflow-hidden rounded-2xl border border-line/50 bg-white sm:size-32">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-contain p-2"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] text-brass-deep uppercase">
                      {typeLabel(product.type)} · {materialLabel(product.material)} · {product.cm}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-ink">
                      {product.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">
                      {product.story}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-ink tabular-nums">
                        1 pc: {kes(singleUnit)}
                      </span>
                      <span className="text-stone">·</span>
                      <span className="font-semibold text-brass-deep tabular-nums">
                        50+ pcs: {kes(unitPrice(product, 50, effectiveSizeId))} each
                      </span>
                    </div>
                  </div>
                </div>

                {/* Two Intuitive Picking Paths */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="surface-soft flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line/80 px-4 text-sm font-semibold text-ink transition-colors hover:border-brass"
                  >
                    <Search className="size-4 text-brass-deep" />
                    Switch Award ({products.length})
                  </button>
                  <Link
                    to="/shop"
                    search={{ bulkPick: "1", selected: product.slug }}
                    className="surface-card flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-ink/35 px-4 text-sm font-semibold text-ink no-underline transition-colors hover:border-ink"
                  >
                    <Store className="size-4 text-brass-deep" />
                    Browse Visual Shop &amp; Return →
                  </Link>
                </div>

                <div className="mt-6 flex items-center justify-end border-t border-line/50 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="brass-sheen inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#c79a32] px-6 text-sm font-bold text-[#230c0f] shadow-sm hover:bg-[#d8ab43]"
                  >
                    Continue: Quantity &amp; Pricing
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </section>
            ) : null}

            {/* STEP 2: QUANTITY & HEIGHT */}
            {step === 2 ? (
              <section className="surface-card rounded-3xl border border-line/65 p-5 shadow-2xs sm:p-6">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
                  Step 02 · Volume tier pricing
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                  How many pieces do you need?
                </h2>

                {/* Quick Tier Break Cards */}
                <div
                  role="group"
                  aria-label="Volume tier breaks"
                  className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5"
                >
                  {QTY_BREAKS.map((tier) => {
                    const tierUnit = unitPrice(product, tier, effectiveSizeId);
                    const pct =
                      singleUnit > tierUnit
                        ? Math.round(((singleUnit - tierUnit) / singleUnit) * 100)
                        : 0;
                    const active = currentBreak === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => {
                          setQty(tier);
                          setAddedToCart(false);
                        }}
                        className={cn(
                          "rounded-2xl border p-2.5 text-left transition-all",
                          active
                            ? "border-ink bg-ink text-cream shadow-sm"
                            : "surface-soft border-line/75 text-ink hover:border-brass",
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={cn(
                              "font-mono text-[11px] font-semibold",
                              active ? "text-[#f2d58e]" : "text-stone",
                            )}
                          >
                            {tier === 50 ? "50+" : `${tier} pcs`}
                          </span>
                          {pct > 0 ? (
                            <span
                              className={cn(
                                "rounded px-1 py-0.5 font-mono text-[9px] font-bold",
                                active
                                  ? "bg-[#c79a32] text-[#230c0f]"
                                  : "bg-emerald-50 text-emerald-700",
                              )}
                            >
                              -{pct}%
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 font-mono text-xs font-bold tabular-nums sm:text-sm">
                          {kes(tierUnit)}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Exact Stepper */}
                <div className="surface-soft mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line/70 p-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">Exact quantity</p>
                    <p className="text-xs text-stone">
                      {nextBreak
                        ? `Add ${nextBreak - orderQty} more to unlock ${nextBreak}+ pricing (-${nextBreakSavingsPct}%)`
                        : "Maximum 50+ bulk discount unlocked"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={orderQty <= 1}
                      onClick={() => {
                        setQty((c) => Math.max(1, c - 1));
                        setAddedToCart(false);
                      }}
                      aria-label="Decrease quantity"
                      className="surface-card grid size-10 place-items-center rounded-xl border border-line/80 text-ink hover:border-brass disabled:opacity-40"
                    >
                      <Minus className="size-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={MAX_BULK_NAMES}
                      value={orderQty}
                      onChange={(e) => {
                        setQty(
                          Math.min(
                            MAX_BULK_NAMES,
                            Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                          ),
                        );
                        setAddedToCart(false);
                      }}
                      aria-label="Bulk quantity"
                      className="surface-card h-10 w-20 rounded-xl border border-line/80 text-center font-mono text-base font-bold text-ink tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={orderQty >= MAX_BULK_NAMES}
                      onClick={() => {
                        setQty((c) => Math.min(MAX_BULK_NAMES, c + 1));
                        setAddedToCart(false);
                      }}
                      aria-label="Increase quantity"
                      className="surface-card grid size-10 place-items-center rounded-xl border border-line/80 text-ink hover:border-brass disabled:opacity-40"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Optional Height Selector */}
                {product.sized ? (
                  <div className="mt-5">
                    <p className="mb-2 text-xs font-semibold tracking-wider text-stone uppercase">
                      Award Height
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {SIZES.map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setSizeId(sz.id)}
                          className={cn(
                            "rounded-xl border px-3 py-2 text-left text-xs transition-colors sm:text-sm",
                            sizeId === sz.id
                              ? "border-ink bg-ink font-semibold text-cream"
                              : "surface-soft border-line/75 text-ink hover:border-brass",
                          )}
                        >
                          <span className="block font-semibold">{sz.label}</span>
                          <span className="block text-[11px] opacity-80">{sz.note}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-6 flex items-center justify-between border-t border-line/50 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone hover:text-ink"
                  >
                    <ArrowLeft className="size-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="brass-sheen inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#c79a32] px-6 text-sm font-bold text-[#230c0f] shadow-sm hover:bg-[#d8ab43]"
                  >
                    Continue: Logos &amp; Names
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </section>
            ) : null}

            {/* STEP 3: CUSTOMIZE — METHOD, LOGOS & RECIPIENT NAMES */}
            {step === 3 ? (
              <section className="surface-card rounded-3xl border border-line/65 p-5 shadow-2xs sm:p-6">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
                  Step 03 · Branding &amp; personalisation
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                  How should we customise your {orderQty} awards?
                </h2>

                {/* 1. Branding Method */}
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold tracking-wider text-stone uppercase">
                    1 · Branding method
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {brandingMethods.map((method) => {
                      const active = activeMethod?.id === method.id;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() =>
                            setEngraving((prev) => ({ ...prev, brandingMethod: method.id }))
                          }
                          className={cn(
                            "rounded-2xl border p-3 text-left transition-all",
                            active
                              ? "border-ink bg-ink text-cream shadow-xs"
                              : "surface-soft border-line/75 text-ink hover:border-brass",
                          )}
                        >
                          <span className="block text-xs font-bold">{method.label}</span>
                          <span className="mt-0.5 block text-[11px] opacity-75">
                            {method.detail}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Logo / Studio Proof Bar */}
                <div className="hero-obsidian-stage mt-5 rounded-2xl border border-[#e5bf68]/30 p-4 text-[#fff8eb]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-mono text-[10px] tracking-wider text-[#f2d58e] uppercase">
                        2 · Company logo, crest &amp; placement
                      </p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {engraving.customPreviewUrl
                          ? engraving.customSummary || "Logo & custom layout ready"
                          : "Place art in Studio or attach AI / PDF / PNG on WhatsApp"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStudioOpen(true)}
                        className="brass-sheen inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#c79a32] px-4 text-xs font-bold text-[#230c0f] hover:bg-[#d8ab43]"
                      >
                        <PenTool className="size-3.5" />
                        {engraving.customPreviewUrl ? "Edit in Studio" : "Open Live Studio"}
                      </button>
                      <a
                        href={bulkWhatsAppHref}
                        target="_blank"
                        rel="noreferrer"
                        onClick={handleBulkWhatsAppClick}
                        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-100 no-underline transition-colors hover:border-emerald-300 hover:bg-emerald-500/25"
                      >
                        <MessageCircle className="size-3.5 text-emerald-300" />
                        Share Artwork on WhatsApp
                      </a>
                    </div>
                  </div>
                </div>

                {/* 3. Shared Wording & Wording Mode */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-stone uppercase">
                    Shared ceremony line
                    <input
                      type="text"
                      value={line2}
                      maxLength={36}
                      onChange={(e) => setLine2(e.target.value)}
                      className="surface-soft mt-1 min-h-11 w-full rounded-xl border border-line/75 px-3 text-sm font-normal text-ink outline-none focus:border-brass"
                    />
                  </label>
                  {product.lines === 3 ? (
                    <label className="text-xs font-semibold text-stone uppercase">
                      Organisation or year
                      <input
                        type="text"
                        value={line3}
                        maxLength={36}
                        onChange={(e) => setLine3(e.target.value)}
                        className="surface-soft mt-1 min-h-11 w-full rounded-xl border border-line/75 px-3 text-sm font-normal text-ink outline-none focus:border-brass"
                      />
                    </label>
                  ) : null}
                </div>

                {/* 4. Recipient Names Mode Toggle */}
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold tracking-wider text-stone uppercase">
                    3 · Recipient names across this run
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setWordingMode("shared")}
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition-colors",
                        wordingMode === "shared"
                          ? "border-ink bg-ink text-cream"
                          : "surface-soft border-line/75 text-ink hover:border-brass",
                      )}
                    >
                      <Layers className="size-4 shrink-0" />
                      <span>Same logo &amp; wording on all {qty} awards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWordingMode("roster")}
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition-colors",
                        wordingMode === "roster"
                          ? "border-ink bg-ink text-cream"
                          : "surface-soft border-line/75 text-ink hover:border-brass",
                      )}
                    >
                      <Users className="size-4 shrink-0" />
                      <span>Different recipient name per award</span>
                    </button>
                  </div>

                  {wordingMode === "roster" ? (
                    <div className="surface-soft mt-3 rounded-2xl border border-line/75 p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          One name per line (max {MAX_NAME_LENGTH} chars)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setNamesText(SAMPLE_ROSTER);
                              setPreviewIdx(0);
                            }}
                            className="rounded-full border border-line bg-cream px-2.5 py-0.5 font-mono text-[11px] font-medium text-brass-deep hover:border-brass"
                          >
                            Load 12 samples
                          </button>
                          {namesText ? (
                            <button
                              type="button"
                              onClick={() => setNamesText("")}
                              className="text-xs text-stone hover:text-ink"
                            >
                              Clear
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <TextArea
                        rows={4}
                        className="min-h-28 w-full rounded-xl text-sm"
                        value={namesText}
                        onChange={(e) => {
                          setNamesText(e.target.value);
                          setPreviewIdx(0);
                          setAddedToCart(false);
                        }}
                        placeholder={"Amina Hassan\nJames Otieno\nWanjiku Njeri"}
                      />
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-stone">
                          {names.length > 0
                            ? `${names.length} names queued · quantity synced automatically`
                            : "Paste from Excel or type names line by line"}
                        </span>
                        {longNames.length > 0 ? (
                          <span className="font-semibold text-brass-deep">
                            {longNames.length} over {MAX_NAME_LENGTH} chars
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Lettering compact pills */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-stone uppercase">Lettering:</span>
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
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        font === id
                          ? "border-ink bg-ink text-cream"
                          : "surface-soft border-line/75 text-ink hover:border-brass",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-line/50 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone hover:text-ink"
                  >
                    <ArrowLeft className="size-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="brass-sheen inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#c79a32] px-6 text-sm font-bold text-[#230c0f] shadow-sm hover:bg-[#d8ab43]"
                  >
                    Review &amp; Checkout
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </section>
            ) : null}

            {/* STEP 4: REVIEW & ORDER OR FORMAL QUOTE */}
            {step === 4 ? (
              <section className="surface-card rounded-3xl border border-line/65 p-5 shadow-2xs sm:p-6">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
                  Step 04 · Finalize bulk run
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                  Ready to order or request LPO quote
                </h2>

                <dl className="surface-soft mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-line/70 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-stone">Award</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{product.name}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">Quantity &amp; Tier</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                      {orderQty} pcs ({kes(unit)}/ea)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone">Method</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{activeMethod?.label}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">Wording / Names</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {wordingMode === "roster"
                        ? `${names.length} individual names`
                        : "Uniform across run"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone">Logo / Studio Proof</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {engraving.customPreviewUrl ? "Custom design ready" : "Set via proof link"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone">Bulk Savings</dt>
                    <dd className="mt-0.5 font-semibold text-emerald-700">
                      {savingsPct > 0 ? `${savingsPct}% off` : "Standard rate"}
                    </dd>
                  </div>
                </dl>

                {/* Primary Order Action */}
                <div className="mt-5 space-y-2.5">
                  {addedToCart ? (
                    <Link
                      to="/cart"
                      className="brass-sheen flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-base font-bold text-white no-underline shadow-md hover:bg-emerald-700"
                    >
                      <Check className="size-5" />
                      Added to Cart — Proceed to Checkout
                      <ArrowRight className="size-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddBulkToCart}
                      className="brass-sheen flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#c79a32] px-6 text-base font-bold text-[#230c0f] shadow-[0_10px_28px_rgb(199_154_50/28%)] transition-all hover:bg-[#d8ab43]"
                    >
                      <ShoppingBag className="size-4" />
                      Add {orderQty} Awards to Cart — {kes(total)}
                    </button>
                  )}
                  <p className="text-center text-xs text-stone">
                    Digital proof is sent for approval before workshop cutting.
                  </p>
                </div>

                {/* Direct WhatsApp Artwork & Details Handoff */}
                <div className="mt-4">
                  <a
                    href={bulkWhatsAppHref}
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleBulkWhatsAppClick}
                    className="surface-soft flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-emerald-600/35 px-4 py-3 text-left no-underline transition-colors hover:border-emerald-600/70"
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                        <MessageCircle className="size-4.5" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink sm:text-sm">
                          Share Artwork &amp; Run Details on WhatsApp
                        </p>
                        <p className="text-[11px] text-stone">
                          Opens a pre-filled template so you can attach your logo (AI, PDF, PNG) or
                          Excel name list directly.
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                  </a>
                </div>

                {/* Toggle Formal LPO / Quote Form */}
                <div className="mt-6 border-t border-line/50 pt-5">
                  <button
                    type="button"
                    onClick={() => setQuoteMode((q) => !q)}
                    className="hero-obsidian-stage flex w-full items-center justify-between gap-3 rounded-2xl border border-[#e5bf68]/30 p-4 text-left text-[#fff8eb] transition-colors hover:border-[#e5bf68]/65"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="size-5 shrink-0 text-[#f2d58e]" />
                      <div>
                        <p className="text-xs font-bold text-[#f2d58e]">
                          Need an LPO or Formal Written Quote?
                        </p>
                        <p className="text-xs text-[#fff8eb]/75">
                          We attach KRA PIN &amp; official proforma invoice for finance teams.
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl border border-[#e5bf68]/30 bg-[#c79a32]/15 px-3 py-1.5 text-xs font-bold text-[#f2d58e]">
                      {quoteMode ? "Hide Form" : "Open Quote →"}
                    </span>
                  </button>

                  {quoteMode ? (
                    <div className="surface-soft mt-4 rounded-2xl border border-line/70 p-4 sm:p-5">
                      <div className="mb-3 flex items-center justify-between gap-2 border-b border-line/50 pb-2.5">
                        <p className="font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
                          Formal LPO / Proforma Request
                        </p>
                        <button
                          type="button"
                          onClick={() => setQuoteMode(false)}
                          aria-label="Close formal quote form"
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-ink-soft hover:border-brass hover:text-ink"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          Close
                        </button>
                      </div>
                      <QuoteForm context={quoteContext} />
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-line/50 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone hover:text-ink"
                  >
                    <ArrowLeft className="size-4" />
                    Back to Customize
                  </button>
                </div>
              </section>
            ) : null}
          </div>

          {/* Right Column: Live Sticky Estimate & Preview */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="surface-card overflow-hidden rounded-3xl border border-line/65 p-4 shadow-(--shadow-border) sm:p-5">
              <div className="flex items-center justify-between gap-2 pb-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold tracking-wider text-brass-deep uppercase">
                    Live Run Preview
                  </p>
                  <p className="truncate font-display text-lg font-medium text-ink">
                    {activePreviewName ? `Winner: ${activePreviewName}` : product.name}
                  </p>
                </div>
                {savingsPct > 0 ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#c79a32]/20 px-2.5 py-1 font-mono text-[11px] font-bold text-brass-deep">
                    <TrendingDown className="size-3" />-{savingsPct}%
                  </span>
                ) : null}
              </div>

              <div className="overflow-hidden rounded-2xl border border-line/50 bg-white">
                {engraving.customPreviewUrl ? (
                  <img
                    src={engraving.customPreviewUrl}
                    alt={`Custom preview for ${product.name}`}
                    className="aspect-[4/3] w-full object-contain p-3"
                  />
                ) : (
                  <AwardPreview
                    product={product}
                    engraving={previewEngraving}
                    backdrop="parchment"
                    className="aspect-[4/3] w-full"
                  />
                )}
              </div>

              {names.length > 1 ? (
                <div className="surface-soft mt-3 flex items-center justify-between rounded-xl border border-line/65 px-3 py-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewIdx((i) => (i - 1 + names.length) % names.length)}
                    className="inline-flex min-h-8 items-center gap-1 font-medium text-ink hover:text-brass-deep"
                  >
                    <ChevronLeft className="size-3.5" />
                    Prev
                  </button>
                  <span className="font-mono text-stone tabular-nums">
                    {Math.min(previewIdx, names.length - 1) + 1} of {names.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewIdx((i) => (i + 1) % names.length)}
                    className="inline-flex min-h-8 items-center gap-1 font-medium text-ink hover:text-brass-deep"
                  >
                    Next
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              ) : null}

              <div className="surface-soft mt-4 rounded-2xl border border-line/65 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-stone">
                    {orderQty} × {kes(unit)}
                  </span>
                  <span className="font-display text-2xl font-bold text-ink tabular-nums">
                    {kes(total)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  {activeMethod?.label ?? "Laser Engraved"} · Ready in ~{product.lead}d after proof
                </p>
                <a
                  href={bulkWhatsAppHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={handleBulkWhatsAppClick}
                  className="surface-card mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-600/35 px-3 text-xs font-semibold text-emerald-800 no-underline transition-colors hover:border-emerald-600/75 dark:text-emerald-300"
                >
                  <MessageCircle className="size-3.5 shrink-0" />
                  Share Artwork &amp; Quote on WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modal 1: Searchable Visual Award Picker inside /bulk */}
      {pickerOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Choose an award"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="surface-card flex max-h-[85svh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line/65 shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-line/60 px-4 py-3.5 sm:px-5 sm:py-4">
              <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
                Choose an award for bulk order
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close picker"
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
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Search award name, SKU, or material..."
                  className="surface-soft min-h-10 w-full rounded-xl border border-line/75 pr-3 pl-9 text-base text-ink outline-none focus:border-brass sm:text-sm"
                />
              </div>
              <select
                value={pickerType}
                onChange={(e) => setPickerType(e.target.value)}
                className="surface-soft min-h-10 rounded-xl border border-line/75 px-3 text-xs font-medium text-ink"
              >
                <option value="all">All Categories</option>
                {TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
              <div className="grid auto-rows-max content-start grid-cols-2 gap-3 sm:grid-cols-3">
                {filteredCatalog.map((item) => {
                  const selected = item.slug === product.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => {
                        setSlug(item.slug);
                        setEngraving(blankEngraving());
                        setAddedToCart(false);
                        setPickerOpen(false);
                        setStep(2);
                      }}
                      className={cn(
                        "surface-soft flex flex-col overflow-hidden rounded-2xl border text-left transition-all hover:border-brass",
                        selected ? "border-ink ring-2 ring-ink/25" : "border-line/70",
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
                        <p className="mt-1 font-mono text-xs font-bold text-brass-deep">
                          {kes(unitPrice(item, 5))}{" "}
                          <span className="font-normal text-stone">(5+)</span>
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

      {/* Modal 2: Starter Ceremony Packs Drawer */}
      {packsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Matched Ceremony Packs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPacksOpen(false);
          }}
        >
          <div className="surface-card flex max-h-[85svh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line/65 shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-line/60 px-5 py-4">
              <h2 className="font-display text-xl font-semibold text-ink">
                Ready-Made Ceremony Packs
              </h2>
              <button
                type="button"
                onClick={() => setPacksOpen(false)}
                aria-label="Close starter packs"
                className="rounded-xl p-2 text-stone hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
              <div className="grid auto-rows-max gap-3">
                {packs.map((pack) => {
                  const packCount = pack.items.reduce((s, it) => s + it.qty, 0);
                  const packTotal = pack.items.reduce((s, it) => {
                    const piece = getProduct(it.slug, products);
                    return piece ? s + unitPrice(piece, it.qty, "classic") * it.qty : s;
                  }, 0);
                  return (
                    <div
                      key={pack.id}
                      className="surface-soft rounded-2xl border border-line/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-ink">
                            {pack.title}
                          </h3>
                          <p className="text-xs text-stone">
                            {packCount} awards · {pack.items.length} silhouettes
                          </p>
                        </div>
                        <span className="font-display text-lg font-bold text-brass-deep">
                          {kes(packTotal)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-ink-soft">{pack.blurb}</p>
                      <button
                        type="button"
                        onClick={() => {
                          for (const item of pack.items) {
                            const piece = getProduct(item.slug, products);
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
                          toast.success(`${pack.title} added to cart.`);
                          setPacksOpen(false);
                        }}
                        className="mt-3 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-cream hover:bg-ink-soft"
                      >
                        Add Pack to Cart
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal 3: LPO & KRA Procurement Notes */}
      {procurementOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="LPO and KRA Details"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setProcurementOpen(false);
          }}
        >
          <div className="surface-card w-full max-w-lg rounded-3xl border border-line/65 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line/50 pb-3">
              <h2 className="font-display text-xl font-semibold text-ink">
                Finance, LPO &amp; KRA Details
              </h2>
              <button
                type="button"
                onClick={() => setProcurementOpen(false)}
                className="rounded-xl p-1.5 text-stone hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-stone uppercase">Company</dt>
                <dd className="font-medium text-ink">{BRAND.parent}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone uppercase">Desk Address</dt>
                <dd className="font-medium text-ink">{BRAND.address}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone uppercase">Email</dt>
                <dd className="font-medium text-ink">{BRAND.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone uppercase">Phone</dt>
                <dd className="font-medium text-ink">{BRAND.phoneDisplay}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-ink-soft">
              KRA PIN, VAT treatment, and numbered tax invoices are issued upon proforma approval.
              Bulk runs over KSh 50,000 require a 50% deposit prior to engraving.
            </p>
          </div>
        </div>
      ) : null}

      {/* Live Customization Studio Modal */}
      {studioOpen ? (
        <LiveCustomizer
          baseImage={product.image}
          productName={product.name}
          materialType={product.material}
          defaultPlate={product.plate}
          initialLines={[names[0] ?? "", line2, product.lines === 3 ? line3 : ""]}
          initialMethod={activeMethod?.id}
          initialBulkNames={names}
          onClose={() => setStudioOpen(false)}
        />
      ) : null}
    </div>
  );
}
