import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  Minus,
  PenTool,
  Plus,
  Ruler,
  Scale,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from "react";
import { toast } from "sonner";
import LiveCustomizer, { type CustomizationSavedDetail } from "@/components/LiveCustomizer";
import { ProductCard } from "@/components/product-card";
import { getApprovedCustomerReviews } from "@/lib/reviews/functions";
import { BRAND, waLink } from "@/lib/brand";
import { getBrandingMethod } from "@/lib/branding";
import { SIZES, materialLabel, relatedProducts, unitPrice } from "@/lib/catalog";
import { getPublicCatalog } from "@/lib/catalog/functions";
import { useCatalog } from "@/lib/catalog/context";
import { applyStudioDetailToEngraving, blankEngraving, useShop, useShopReady } from "@/lib/store";
import { canonicalUrl, serializeJsonLd } from "@/lib/seo";
import { trackTelemetryEvent } from "@/lib/telemetry";
import { cn, formatDay, isRushEligible, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/shop/$slug")({
  loader: async ({ params }) => {
    const catalog = await getPublicCatalog();
    return (
      catalog.products.find(
        (product) => product.slug === params.slug || product.legacySlug === params.slug,
      ) ?? null
    );
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} | TouchAwards` },
          {
            name: "description",
            content: `Shop the ${loaderData.name} in Nairobi. Compare quantity pricing, launch our Live Customization Studio and check delivery timing for your event.`,
          },
        ]
      : [
          { title: "Award not found | TouchAwards" },
          { name: "robots", content: "noindex,nofollow" },
        ],
    links: loaderData ? [{ rel: "canonical", href: canonicalUrl(`/shop/${loaderData.slug}`) }] : [],
  }),
  component: ProductPage,
});

type ProductReviewItem = {
  id: string;
  productSlug: string;
  displayName: string;
  rating: number;
  title: string;
  body: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
};

function ProductPage() {
  const product = Route.useLoaderData();
  const { products } = useCatalog();
  const ready = useShopReady();
  const addLine = useShop((s) => s.addLine);
  const compare = useShop((s) => s.compare);
  const toggleCompare = useShop((s) => s.toggleCompare);
  const draft = useShop((s) => s.draft);
  const setDraft = useShop((s) => s.setDraft);
  const navigate = useNavigate();
  const [photo, setPhoto] = useState(0);
  const [qty, setQty] = useState(1);
  const [sizeId, setSizeId] = useState("classic");
  const [engraving, setEngraving] = useState(blankEngraving);
  const [namesText, setNamesText] = useState("");
  const [studioOpen, setStudioOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [zoomStyle, setZoomStyle] = useState<CSSProperties>({});
  const [justAdded, setJustAdded] = useState(false);
  const [rushOpen, setRushOpen] = useState(false);
  const [rushEventDate, setRushEventDate] = useState("");
  const [rushArea, setRushArea] = useState("Nairobi CBD / Westlands");
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  useEffect(() => {
    setPhoto(0);
    setQty(1);
    setSizeId("classic");
    setEngraving(blankEngraving());
    setNamesText("");
    setStudioOpen(false);
    setLightboxOpen(false);
    setJustAdded(false);
    if (product?.slug) {
      trackTelemetryEvent({
        eventType: "product_view",
        path: `/shop/${product.slug}`,
        productSlug: product.slug,
      });
    }
  }, [product?.slug]);

  useEffect(() => {
    if (!product?.slug) return;
    let cancelled = false;
    setReviewsLoaded(false);
    void getApprovedCustomerReviews({ data: { productSlug: product.slug } })
      .then((rows) => {
        if (!cancelled) {
          setReviews(rows as ProductReviewItem[]);
          setReviewsLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReviews([]);
          setReviewsLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [product?.slug]);

  useEffect(() => {
    const onCustomizationSaved = (event: Event) => {
      const detail = (event as CustomEvent<CustomizationSavedDetail>).detail;
      if (!detail) return;
      setEngraving((current) => applyStudioDetailToEngraving(current, detail));
      setPhoto(0);
      if (detail.fulfillmentPayload.bulk_names.length > 0) {
        setNamesText(detail.fulfillmentPayload.bulk_names.join("\n"));
        setQty(detail.fulfillmentPayload.bulk_names.length);
      } else if (detail.quantity > 1) {
        setQty(detail.quantity);
      }
      toast.success("Custom award design applied.");
    };

    window.addEventListener("customizationSaved", onCustomizationSaved);
    return () => window.removeEventListener("customizationSaved", onCustomizationSaved);
  }, []);

  const names = useMemo(
    () =>
      namesText
        .split(/\n/)
        .map((line) => line.split(",")[0]?.trim() ?? "")
        .filter(Boolean),
    [namesText],
  );

  const rawGallery = useMemo(
    () => (product ? (product.gallery.length ? product.gallery : [product.image]) : []),
    [product],
  );
  const displayImages = useMemo(
    () =>
      engraving.customPreviewUrl
        ? [
            engraving.customPreviewUrl,
            ...rawGallery.filter((img) => img !== engraving.customPreviewUrl),
          ]
        : rawGallery,
    [engraving.customPreviewUrl, rawGallery],
  );

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight" && displayImages.length > 1) {
        setPhoto((prev) => (prev + 1) % displayImages.length);
      }
      if (event.key === "ArrowLeft" && displayImages.length > 1) {
        setPhoto((prev) => (prev - 1 + displayImages.length) % displayImages.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, displayImages.length]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">That award is not in the house.</h1>
        <Link to="/shop" className="mt-4 inline-block text-brass-deep underline">
          Back to the shop
        </Link>
      </div>
    );
  }

  const selectedProduct = product;
  const isCompared = ready && compare.includes(selectedProduct.slug);
  const orderQty = names.length > 1 ? names.length : qty;
  const singleUnit = unitPrice(selectedProduct, 1, selectedProduct.sized ? sizeId : undefined);
  const unit = unitPrice(selectedProduct, orderQty, selectedProduct.sized ? sizeId : undefined);
  const savingsPct = singleUnit > unit ? Math.round(((singleUnit - unit) / singleUnit) * 100) : 0;
  const total = unit * orderQty;
  const eta = readyDate(selectedProduct.lead, draft.place);
  const activeImage =
    displayImages[Math.min(photo, displayImages.length - 1)] ?? selectedProduct.image;
  const rawActiveImage =
    rawGallery[
      Math.min(engraving.customPreviewUrl ? Math.max(0, photo - 1) : photo, rawGallery.length - 1)
    ] ?? selectedProduct.image;
  const hasLongNames = names.some((name) => name.length > 24);

  const productStructuredData = serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "Product",
    name: selectedProduct.name,
    description: selectedProduct.story,
    sku: selectedProduct.sku,
    image: rawGallery.map((image) => canonicalUrl(image)),
    url: canonicalUrl(`/shop/${selectedProduct.slug}`),
    offers: {
      "@type": "Offer",
      priceCurrency: "KES",
      price: unitPrice(selectedProduct, 1, selectedProduct.sized ? "classic" : undefined),
      url: canonicalUrl(`/shop/${selectedProduct.slug}`),
      seller: {
        "@type": "Organization",
        name: BRAND.parent,
      },
    },
  });

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - left) / width) * 100;
    const y = ((event.clientY - top) / height) * 100;
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: "scale(2.15)",
      transition: "transform 0.1s ease-out",
    });
  }

  function commitLineToCart() {
    if (hasLongNames) {
      toast.error(
        "Some recipient names exceed 24 characters. Please trim them inside Studio or Bulk Order.",
      );
      return false;
    }
    addLine({
      slug: selectedProduct.slug,
      qty: orderQty,
      sizeId: selectedProduct.sized ? sizeId : undefined,
      engraving: {
        ...engraving,
        brandingMethod:
          getBrandingMethod(selectedProduct, engraving.brandingMethod)?.id ??
          engraving.brandingMethod,
        logoScale: engraving.logoScale ?? 1,
      },
      names,
      addons: [],
    });
    setDraft({
      place: draft.place,
      town: draft.place === "upcountry" ? draft.town : "Nairobi",
    });
    return true;
  }

  function addToCart() {
    if (justAdded) {
      void navigate({ to: "/cart" });
      return;
    }
    if (!commitLineToCart()) return;
    setJustAdded(true);
    toast.success(`${selectedProduct.name} added to cart.`, {
      action: {
        label: "Review cart",
        onClick: () => void navigate({ to: "/cart" }),
      },
    });
  }

  function expressCheckout() {
    if (!justAdded && !commitLineToCart()) return;
    void navigate({ to: "/checkout" });
  }

  return (
    <div className="min-h-screen pb-28 lg:pb-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productStructuredData }}
      />

      {/* Top Breadcrumb Bar */}
      <div className="surface-bar border-b border-line/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-sm text-stone">
            <Link
              to="/shop"
              className="inline-flex shrink-0 items-center gap-1 font-medium text-brass-deep no-underline transition-colors hover:text-ink"
            >
              <ChevronLeft className="size-4" />
              Back to Shop
            </Link>
            <span className="opacity-40">/</span>
            <span className="truncate font-medium text-ink">{selectedProduct.name}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (!isCompared && compare.length >= 3) {
                  toast.info("Up to 3 awards can be compared at once.");
                  return;
                }
                toggleCompare(selectedProduct.slug);
              }}
              aria-pressed={isCompared}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                isCompared
                  ? "border-ink bg-ink text-cream"
                  : "surface-card border-line/80 text-ink hover:border-brass",
              )}
            >
              {isCompared ? <Check className="size-3.5" /> : <Scale className="size-3.5" />}
              {isCompared ? "Comparing" : "Compare"}
            </button>
            <span className="hidden font-mono text-xs text-stone sm:inline">
              SKU {selectedProduct.sku}
            </span>
          </div>
        </div>
      </div>

      {/* Main Showcase + Details Grid */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2 lg:gap-12 xl:gap-14">
          {/* Left Column: Vertical Thumbnails + Clean White Showcase + Live Studio CTA */}
          <div className="flex flex-col gap-4 md:sticky md:top-24">
            <div className="flex flex-col-reverse gap-3.5 md:flex-row">
              {displayImages.length > 1 ? (
                <div className="flex shrink-0 gap-3 overflow-x-auto pb-1 md:max-h-[500px] md:w-20 md:flex-col md:overflow-y-auto md:pb-0">
                  {displayImages.map((src, index) => (
                    <button
                      key={`${src.slice(0, 48)}-${index}`}
                      type="button"
                      onClick={() => setPhoto(index)}
                      aria-label={`View image ${index + 1} of ${selectedProduct.name}`}
                      className={cn(
                        "relative size-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-white transition-all",
                        photo === index
                          ? "border-brass shadow-sm"
                          : "border-line/50 opacity-65 hover:opacity-100",
                      )}
                    >
                      <img src={src} alt="" className="h-full w-full object-contain p-1.5" />
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-1 flex-col gap-3.5">
                <div
                  onClick={() => setLightboxOpen(true)}
                  onMouseMove={handleMouseMove}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => {
                    setIsHovering(false);
                    setZoomStyle({});
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setLightboxOpen(true);
                    }
                  }}
                  aria-label={`Zoom or open lightbox for ${selectedProduct.name}`}
                  className="group relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-3xl border border-line/65 bg-white shadow-[0_6px_26px_rgb(27_13_15/5%)] sm:aspect-square"
                >
                  <img
                    src={activeImage}
                    alt={selectedProduct.name}
                    style={isHovering ? zoomStyle : undefined}
                    className="h-full w-full object-contain p-2 transition-transform duration-100 ease-out sm:p-4"
                  />

                  <span className="pointer-events-none absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-xl bg-[#c79a32] px-3 py-1.5 text-xs font-semibold text-[#230c0f] shadow-xs">
                    <PenTool className="size-3.5" aria-hidden="true" />
                    Customizable
                  </span>

                  {engraving.customPreviewUrl && photo === 0 ? (
                    <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs">
                      <Check className="size-3.5" aria-hidden="true" />
                      Studio preview
                    </span>
                  ) : selectedProduct.ready ? (
                    <span className="pointer-events-none absolute top-4 left-4 rounded-xl bg-[#1b0d0f]/85 px-3 py-1.5 text-xs font-medium text-[#fff8eb] shadow-xs">
                      Stocked blank
                    </span>
                  ) : selectedProduct.kenyan ? (
                    <span className="pointer-events-none absolute top-4 left-4 rounded-xl bg-[#1b0d0f]/85 px-3 py-1.5 text-xs font-medium text-[#f2d58e] shadow-xs">
                      Kenyan design
                    </span>
                  ) : null}
                </div>

                {/* Outlined Live Studio CTA below image */}
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="surface-card flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-brass-deep px-5 py-3 text-sm font-bold text-brass-deep shadow-2xs transition-colors hover:border-brass hover:text-ink"
                >
                  <PenTool className="size-4" aria-hidden="true" />
                  {engraving.customPreviewUrl
                    ? "Edit Award Design Live"
                    : "Customize this Award Live"}
                </button>

                {engraving.customPreviewUrl ? (
                  <div className="flex items-center justify-between gap-2 px-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                      <Check className="size-3.5" />
                      {engraving.customSummary || "Custom award artwork applied"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEngraving(blankEngraving());
                        setNamesText("");
                        setPhoto(0);
                      }}
                      className="font-medium text-stone underline underline-offset-4 hover:text-ink"
                    >
                      Clear design
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Right Column: Clean Editorial Details & Strictly Buy + Bulk Order */}
          <div className="space-y-5">
            {/* Eyebrow, Title & Bold Price */}
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                {materialLabel(selectedProduct.material)} · SKU {selectedProduct.sku}
              </p>
              <h1 className="mt-1.5 font-display text-3xl leading-tight font-semibold text-ink sm:text-4xl">
                {selectedProduct.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-baseline gap-3">
                <span className="text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-3xl">
                  {kes(unit)}
                </span>
                {orderQty > 1 ? (
                  <span className="text-sm font-medium text-stone tabular-nums">
                    each · {orderQty} pcs = {kes(total)}
                  </span>
                ) : null}
                {savingsPct > 0 ? (
                  <span className="rounded-full bg-[#c79a32]/20 px-2.5 py-0.5 text-xs font-semibold text-brass-deep">
                    Save {savingsPct}%
                  </span>
                ) : null}
              </div>
            </div>

            {/* Optional Height Selector when applicable */}
            {selectedProduct.sized ? (
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wider text-stone uppercase">
                  Height
                </p>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((size) => (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSizeId(size.id)}
                      aria-pressed={sizeId === size.id}
                      className={cn(
                        "min-h-10 rounded-xl border px-3.5 py-2 text-left text-sm transition-colors",
                        sizeId === size.id
                          ? "border-ink bg-ink text-cream"
                          : "surface-card border-line/75 text-ink hover:border-brass",
                      )}
                    >
                      <span className="font-semibold">{size.label}</span>{" "}
                      <span className="text-xs opacity-80">({size.note})</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* 3 Calm Spec / Trust Pills */}
            <div className="flex flex-wrap gap-2">
              <div className="surface-card inline-flex items-center gap-1.5 rounded-full border border-line/65 px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-2xs">
                <Ruler className="size-3.5 text-brass-deep" aria-hidden="true" />
                {selectedProduct.cm}
              </div>
              <div className="surface-card inline-flex items-center gap-1.5 rounded-full border border-line/65 px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-2xs">
                <Camera className="size-3.5 text-brass-deep" aria-hidden="true" />
                Proof before cutting
              </div>
              {isRushEligible(selectedProduct.lead, orderQty, selectedProduct.ready) ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 shadow-2xs">
                  <Sparkles className="size-3.5 text-emerald-700" aria-hidden="true" />
                  24–48h Express Eligible (1–5 pcs)
                </div>
              ) : (
                <div className="surface-card inline-flex items-center gap-1.5 rounded-full border border-line/65 px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-2xs">
                  <Clock className="size-3.5 text-stone" aria-hidden="true" />
                  Ready {formatDay(eta)} ({selectedProduct.lead}d)
                </div>
              )}
              <button
                type="button"
                onClick={() => setRushOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-brass/55 bg-paper px-3 py-1.5 text-xs font-semibold text-brass-deep hover:border-brass"
              >
                <Clock className="size-3.5" aria-hidden="true" />
                Need it sooner or tonight?
              </button>
            </div>

            {rushOpen ? (
              <div className="rounded-2xl border border-brass/45 bg-cream p-4 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-ink">
                      Tight deadline or same-day / evening presentation?
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">
                      Single pieces &amp; stocked blanks can often be engraved in 24h (or same-day for
                      Nairobi evening surprises). Confirm live workshop stock on WhatsApp before paying.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRushOpen(false)}
                    className="rounded-lg p-1 text-stone hover:bg-paper"
                    aria-label="Close rush check"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="text-[11px] font-semibold text-stone">
                    Event / presentation date
                    <input
                      type="date"
                      value={rushEventDate}
                      onChange={(e) => setRushEventDate(e.target.value)}
                      className="mt-1 h-9 w-full rounded-xl border border-line bg-paper px-2.5 text-xs text-ink"
                    />
                  </label>
                  <label className="text-[11px] font-semibold text-stone">
                    Delivery area / evening drop-off
                    <input
                      type="text"
                      value={rushArea}
                      onChange={(e) => setRushArea(e.target.value)}
                      placeholder="e.g. Westlands, Kilimani, Park Towers"
                      className="mt-1 h-9 w-full rounded-xl border border-line bg-paper px-2.5 text-xs text-ink"
                    />
                  </label>
                </div>
                <a
                  href={waLink(
                    `Hello TouchAwards, I need a RUSH availability check:\n• Award: ${selectedProduct.name} (${selectedProduct.sku})\n• Qty: ${orderQty}\n• Event/Presentation Date: ${rushEventDate || "Within 24–72h"}\n• Area / Timing: ${rushArea}\nCan we engrave and deliver on time?`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  Confirm Live Rush Stock on WhatsApp
                </a>
              </div>
            ) : null}

            {/* About This Award Card */}
            <div className="surface-card rounded-2xl border border-line/65 p-5 shadow-2xs">
              <p className="mb-2.5 text-[11px] font-semibold tracking-wider text-stone uppercase">
                About this award
              </p>
              <p className="text-sm leading-relaxed text-ink-soft">{selectedProduct.story}</p>
              <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 border-t border-line/45 pt-3.5 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-stone">Ideal for</dt>
                  <dd className="mt-0.5 font-medium text-ink">{selectedProduct.ideal}</dd>
                </div>
                <div>
                  <dt className="text-stone">Branding &amp; Finish</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    Laser Engraved · Gold Foil · Full Color UV
                  </dd>
                </div>
              </dl>
            </div>

            {/* Compact Quantity Control */}
            <div className="surface-card flex items-center justify-between gap-4 rounded-2xl border border-line/65 px-4 py-2.5 shadow-2xs">
              <div>
                <p className="text-sm font-semibold text-ink">Quantity</p>
                <p className="text-xs text-stone">
                  {names.length > 1
                    ? `${names.length} recipient names synced`
                    : "Volume savings apply automatically from 5+"}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={names.length > 1 || qty <= 1}
                  onClick={() => {
                    setQty((current) => Math.max(1, current - 1));
                    setJustAdded(false);
                  }}
                  aria-label="Decrease quantity"
                  className="surface-soft grid size-9 place-items-center rounded-xl border border-line/80 text-ink transition-colors hover:border-brass disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={orderQty}
                  disabled={names.length > 1}
                  onChange={(event) => {
                    setQty(
                      Math.min(500, Math.max(1, Number.parseInt(event.target.value, 10) || 1)),
                    );
                    setJustAdded(false);
                  }}
                  aria-label="Award quantity"
                  className="surface-card h-9 w-14 rounded-xl border border-line/80 text-center text-sm font-semibold text-ink tabular-nums"
                />
                <button
                  type="button"
                  disabled={names.length > 1 || qty >= 500}
                  onClick={() => {
                    setQty((current) => Math.min(500, current + 1));
                    setJustAdded(false);
                  }}
                  aria-label="Increase quantity"
                  className="surface-soft grid size-9 place-items-center rounded-xl border border-line/80 text-ink transition-colors hover:border-brass disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>

            {/* Action 1: Primary Buy & Express Checkout Buttons */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={addToCart}
                  className="brass-sheen flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#c79a32] px-4 text-sm font-bold text-[#230c0f] shadow-[0_10px_28px_rgb(199_154_50/28%)] transition-all hover:bg-[#d8ab43] active:scale-[0.99]"
                >
                  {justAdded ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
                  {justAdded ? "In Cart — View Cart" : `Add to Cart — ${kes(total)}`}
                </button>
                <button
                  type="button"
                  onClick={expressCheckout}
                  className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 text-sm font-bold text-cream shadow-sm transition-all hover:bg-ink-soft active:scale-[0.99]"
                >
                  Express Checkout →
                </button>
              </div>
              <p className="text-center text-xs text-stone">
                Free digital engraving proof · Nationwide Kenya delivery
              </p>
            </div>

            {/* Action 2: Bulk Order Obsidian Card */}
            <Link
              to="/bulk"
              search={{ slug: selectedProduct.slug }}
              className="hero-obsidian-stage group flex items-center gap-3.5 rounded-2xl border border-[#e5bf68]/30 p-4 text-[#fff8eb] no-underline shadow-sm transition-all hover:border-[#e5bf68]/65"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#e5bf68]/25 bg-[#c79a32]/12 text-[#f2d58e] transition-colors group-hover:bg-[#c79a32]/20">
                <Building2 className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#f2d58e]">Need this in bulk?</p>
                <p className="mt-0.5 text-xs leading-snug text-[#fff8eb]/70">
                  Brand with your logo · Bulk recipient names · LPO / Invoice · From 5 units
                </p>
              </div>
              <span className="shrink-0 rounded-xl border border-[#e5bf68]/30 bg-[#c79a32]/15 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-[#f2d58e] transition-colors group-hover:bg-[#c79a32] group-hover:text-[#230c0f]">
                Bulk Order →
              </span>
            </Link>

            {/* Workshop Guarantees Strip */}
            <div className="space-y-2.5 rounded-2xl bg-gradient-to-br from-[#2b0b10] to-[#712125] p-5 text-[#fff8eb] shadow-sm">
              {[
                "No award engraved until you approve your digital proof",
                "Inspected, polished, and securely boxed before dispatch",
                "Same-day Nairobi dispatch & tracked upcountry courier",
              ].map((line) => (
                <div key={line} className="flex items-center gap-3">
                  <CheckCircle2 className="size-4 shrink-0 text-[#f2d58e]" aria-hidden="true" />
                  <p className="text-sm text-[#fff8eb]/90">{line}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section className="mt-14 border-t border-line/60 pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
              Customer Reviews
            </h2>
            <Link
              to="/reviews"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-cream no-underline transition-colors hover:bg-ink-soft"
            >
              <PenTool className="size-3.5" aria-hidden="true" />
              Write a Review
            </Link>
          </div>

          {!reviewsLoaded ? (
            <div className="surface-card mt-6 h-32 animate-pulse rounded-2xl border border-line/50 opacity-70" />
          ) : reviews.length === 0 ? (
            <div className="surface-card mt-6 rounded-3xl border border-line/65 px-6 py-12 text-center shadow-2xs">
              <Star className="mx-auto size-7 text-[#c79a32]" aria-hidden="true" />
              <p className="mt-3 font-display text-lg font-medium text-ink">No reviews yet</p>
              <p className="mt-1 text-sm text-stone">
                Be the first ceremony or organisation to review {selectedProduct.name}.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 6).map((review) => (
                <article
                  key={review.id}
                  className="surface-card rounded-2xl border border-line/65 p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[#c79a32]">
                      {Array.from({ length: 5 }).map((_, starIndex) => (
                        <Star
                          key={starIndex}
                          className={cn(
                            "size-3.5",
                            starIndex < review.rating
                              ? "fill-[#c79a32] text-[#c79a32]"
                              : "text-line",
                          )}
                        />
                      ))}
                    </div>
                    {review.isVerifiedPurchase ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Verified Order
                      </span>
                    ) : null}
                  </div>
                  {review.title ? (
                    <h3 className="mt-2.5 font-display text-base font-medium text-ink">
                      {review.title}
                    </h3>
                  ) : null}
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{review.body}</p>
                  <p className="mt-3 text-xs font-medium text-stone">— {review.displayName}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Related Awards */}
        <section className="mt-14 border-t border-line/60 pt-10">
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            In the same family
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {relatedProducts(product, products).map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedProduct.name} gallery`}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close gallery"
            className="absolute top-5 right-5 z-10 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/25"
          >
            <X className="size-6" />
          </button>

          {displayImages.length > 1 ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setPhoto((prev) => (prev - 1 + displayImages.length) % displayImages.length);
              }}
              aria-label="Previous photo"
              className="absolute left-5 z-10 rounded-full bg-white/15 p-3.5 text-white transition-colors hover:bg-white/25"
            >
              <ChevronLeft className="size-6" />
            </button>
          ) : null}

          <div
            className="relative mx-4 flex h-[78vh] w-full max-w-4xl items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={activeImage}
              alt={selectedProduct.name}
              className="max-h-full max-w-full rounded-2xl object-contain"
            />
          </div>

          {displayImages.length > 1 ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setPhoto((prev) => (prev + 1) % displayImages.length);
              }}
              aria-label="Next photo"
              className="absolute right-5 z-10 rounded-full bg-white/15 p-3.5 text-white transition-colors hover:bg-white/25"
            >
              <ChevronRight className="size-6" />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Mobile Sticky Buy Bar */}
      <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-40 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs text-stone">
              {orderQty} {orderQty === 1 ? "award" : "awards"} · Ready {formatDay(eta)}
            </p>
            <p className="truncate font-display text-xl font-semibold text-ink tabular-nums">
              {kes(total)}
            </p>
          </div>
          <button
            type="button"
            onClick={addToCart}
            className="brass-sheen inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#c79a32] px-5 text-sm font-bold text-[#230c0f]"
          >
            {justAdded ? "Review Cart" : "Buy Now"}
          </button>
        </div>
      </div>

      {studioOpen ? (
        <LiveCustomizer
          baseImage={rawActiveImage}
          baseImages={rawGallery}
          activeBaseIndex={Math.min(photo, Math.max(0, rawGallery.length - 1))}
          onSelectBaseIndex={setPhoto}
          productName={selectedProduct.name}
          materialType={selectedProduct.material}
          defaultPlate={selectedProduct.plate}
          initialLines={engraving.lines}
          initialMethod={engraving.brandingMethod}
          initialBulkNames={names}
          onClose={() => setStudioOpen(false)}
        />
      ) : null}
    </div>
  );
}
