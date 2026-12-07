import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarCheck2,
  Check,
  PenTool,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import LiveCustomizer, { type CustomizationSavedDetail } from "@/components/LiveCustomizer";
import { AwardPreview } from "@/components/preview";
import { ProductCard } from "@/components/product-card";
import { BackLink, Button } from "@/components/ui";
import { BRAND, waLink } from "@/lib/brand";
import { getBrandingMethod } from "@/lib/branding";
import {
  ADDONS,
  QTY_BREAKS,
  SIZES,
  materialLabel,
  relatedProducts,
  unitPrice,
  type AddonId,
  type PlaceId,
} from "@/lib/catalog";
import { getPublicCatalog } from "@/lib/catalog/functions";
import { useCatalog } from "@/lib/catalog/context";
import { applyStudioDetailToEngraving, blankEngraving, useShop, useShopReady } from "@/lib/store";
import { canonicalUrl, serializeJsonLd } from "@/lib/seo";
import { cn, formatDay, kes, readyDate } from "@/lib/utils";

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
  const [addons, setAddons] = useState<AddonId[]>([]);
  const [place, setPlace] = useState<PlaceId>(draft.place);
  const [eventDate, setEventDate] = useState(draft.eventDate);
  const [town, setTown] = useState(draft.town);
  const [engraving, setEngraving] = useState(blankEngraving);
  const [namesText, setNamesText] = useState("");
  const [nameIndex, setNameIndex] = useState(0);
  const [stageLighting, setStageLighting] = useState<"parchment" | "obsidian">("obsidian");
  const [studioOpen, setStudioOpen] = useState(false);

  useEffect(() => {
    setPlace(draft.place);
    setEventDate(draft.eventDate);
    setTown(draft.town);
  }, [draft.place, draft.eventDate, draft.town]);

  useEffect(() => {
    setPhoto(0);
    setQty(1);
    setSizeId("classic");
    setAddons([]);
    setEngraving(blankEngraving());
    setNamesText("");
    setStudioOpen(false);
    if (window.location.hash === "#engrave") {
      document.getElementById("engrave")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [product?.slug]);

  useEffect(() => {
    const onCustomizationSaved = (event: Event) => {
      const detail = (event as CustomEvent<CustomizationSavedDetail>).detail;
      if (!detail) return;
      setEngraving((current) => applyStudioDetailToEngraving(current, detail));
      if (detail.fulfillmentPayload.bulk_names.length > 0) {
        setNamesText(detail.fulfillmentPayload.bulk_names.join("\n"));
        setQty(detail.fulfillmentPayload.bulk_names.length);
      } else if (detail.quantity > 1) {
        setQty(detail.quantity);
      }
      toast.success("Custom award design applied and ready for cart.");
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
  const longNames = names.filter((name) => name.length > 24);
  const addonEach = addons.reduce(
    (sum, id) => sum + (ADDONS.find((a) => a.id === id)?.price ?? 0),
    0,
  );
  const total = (unit + addonEach) * orderQty;
  const activePriceBreak = [...QTY_BREAKS].reverse().find((quantity) => orderQty >= quantity) ?? 1;
  const eta = readyDate(selectedProduct.lead, place);
  const event = eventDate ? new Date(`${eventDate}T12:00:00`) : null;
  const misses = event ? event < eta : false;
  const shownName = names.length ? names[Math.min(nameIndex, names.length - 1)] : undefined;
  const gallery = selectedProduct.gallery.length
    ? selectedProduct.gallery
    : [selectedProduct.image];
  const active = gallery[Math.min(photo, gallery.length - 1)] ?? selectedProduct.image;
  const previewProduct = { ...selectedProduct, image: active };
  const productStructuredData = serializeJsonLd({
    "@context": "https://schema.org",
    "@type": "Product",
    name: selectedProduct.name,
    description: selectedProduct.story,
    sku: selectedProduct.sku,
    image: (selectedProduct.gallery.length ? selectedProduct.gallery : [selectedProduct.image]).map(
      (image) => canonicalUrl(image),
    ),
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

  function toggleAddon(id: AddonId) {
    setAddons((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function add() {
    if (!engraving.customPreviewUrl && !engraving.lines[0].trim() && names.length === 0) {
      toast.info("Open the Live Customization Studio to design your award first.");
      setStudioOpen(true);
      return;
    }
    if (longNames.length > 0) {
      toast.error(
        `${longNames.length} name(s) exceed 24 characters — shorten them for crisp engraving.`,
      );
      document.getElementById("bulk-names-section")?.scrollIntoView({ behavior: "smooth" });
      return;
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
      addons,
    });
    setDraft({ eventDate, place, town: place === "upcountry" ? town : "Nairobi" });
    toast.success(
      `${selectedProduct.name} added to your cart. Nothing is engraved before proof approval.`,
      {
        action: {
          label: "Review cart",
          onClick: () => void navigate({ to: "/cart" }),
        },
      },
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productStructuredData }}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <BackLink to="/shop" label="Back to shop" />
        <div className="flex items-center gap-3">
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
              "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
              isCompared
                ? "border-ink bg-ink text-cream"
                : "border-line bg-cream text-ink hover:border-brass",
            )}
          >
            {isCompared ? <Check className="size-3.5" /> : <Scale className="size-3.5" />}
            {isCompared ? "Comparing" : "Compare"}
          </button>
          <p className="font-mono text-xs text-stone sm:text-sm">SKU {product.sku}</p>
        </div>
      </div>

      <div className="mt-4 grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div
            className={cn(
              "relative overflow-hidden rounded-3xl border shadow-(--shadow-border) transition-colors duration-300",
              stageLighting === "obsidian"
                ? "hero-obsidian-stage border-[#e5bf68]/30 p-3 sm:p-4"
                : "border-line/70 bg-paper-deep p-2 sm:p-3",
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase",
                  stageLighting === "obsidian"
                    ? "border-[#e5bf68]/35 bg-white/6 text-[#f2d58e]"
                    : "border-line bg-cream text-stone",
                )}
              >
                {engraving.customPreviewUrl
                  ? (engraving.customizationPayload?.customization_type ?? "Custom studio proof")
                  : `${selectedProduct.lines} engraving lines · ${selectedProduct.cm}`}
              </span>
              <div className="inline-flex rounded-full border border-white/15 bg-[#16090b]/85 p-0.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setStageLighting("obsidian")}
                  aria-pressed={stageLighting === "obsidian"}
                  className={cn(
                    "rounded-full px-2.5 py-1 transition-colors",
                    stageLighting === "obsidian"
                      ? "bg-[#c79a32] font-semibold text-[#230c0f]"
                      : "text-[#fff8eb]/80 hover:text-[#fff8eb]",
                  )}
                >
                  Velvet stage
                </button>
                <button
                  type="button"
                  onClick={() => setStageLighting("parchment")}
                  aria-pressed={stageLighting === "parchment"}
                  className={cn(
                    "rounded-full px-2.5 py-1 transition-colors",
                    stageLighting === "parchment"
                      ? "bg-[#fffdf8] font-semibold text-[#712125]"
                      : "text-[#fff8eb]/80 hover:text-[#fff8eb]",
                  )}
                >
                  Daylight
                </button>
              </div>
            </div>
            <AwardPreview
              product={previewProduct}
              engraving={engraving}
              name={shownName}
              backdrop={stageLighting}
              className="aspect-square rounded-2xl sm:aspect-4/5"
            />
          </div>

          {names.length > 1 ? (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-line bg-cream px-3 py-1.5 text-sm">
              <button
                type="button"
                className="min-h-10 px-2 underline underline-offset-4"
                onClick={() => setNameIndex((i) => (i - 1 + names.length) % names.length)}
              >
                Previous name
              </button>
              <span className="text-stone tabular-nums">
                {Math.min(nameIndex, names.length - 1) + 1} of {names.length}
              </span>
              <button
                type="button"
                className="min-h-10 px-2 underline underline-offset-4"
                onClick={() => setNameIndex((i) => (i + 1) % names.length)}
              >
                Next name
              </button>
            </div>
          ) : null}

          {gallery.length > 1 ? (
            <div className="mt-3 flex gap-2">
              {gallery.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPhoto(index)}
                  className={cn(
                    "overflow-hidden rounded-lg border transition-colors",
                    index === photo ? "border-ink" : "border-line/70 hover:border-brass",
                  )}
                >
                  <img src={src} alt="" className="h-20 w-16 bg-paper-deep object-contain p-1" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl">{product.name}</h1>
          <p className="mt-2 text-ink-soft">{product.story}</p>
          <p className="mt-3 text-sm">
            <span className="font-medium">A good fit for:</span> {product.ideal}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-cream px-3 py-2">
              <dt className="text-xs text-stone">Material</dt>
              <dd className="mt-0.5 font-medium">{materialLabel(product.material)}</dd>
            </div>
            <div className="rounded-xl border border-line bg-cream px-3 py-2">
              <dt className="text-xs text-stone">Approx. size</dt>
              <dd className="mt-0.5 font-medium">{product.cm}</dd>
            </div>
            <div className="col-span-2 rounded-xl border border-line bg-cream px-3 py-2 sm:col-span-1">
              <dt className="text-xs text-stone">Engraving</dt>
              <dd className="mt-0.5 font-medium">{product.lead}d after proof</dd>
            </div>
          </dl>

          {product.ready || product.kenyan ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {product.ready ? (
                <span className="rounded-full border border-line px-3 py-1 text-xs text-ink-soft">
                  Blank in stock
                </span>
              ) : null}
              {product.kenyan ? (
                <span className="rounded-full border border-line px-3 py-1 text-xs text-ink-soft">
                  Kenyan-inspired
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 rounded-2xl border border-line bg-paper p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium tracking-wide text-stone uppercase">
                Your estimate · {orderQty} {orderQty === 1 ? "award" : "awards"}
              </p>
              {savingsPct > 0 ? (
                <span className="rounded-full bg-brass/20 px-2.5 py-0.5 text-xs font-semibold text-brass-deep">
                  Bulk tier: save {savingsPct}%
                </span>
              ) : null}
            </div>
            <p className="mt-1 font-display text-3xl tabular-nums">
              {kes(total)} <span className="font-sans text-sm text-stone">estimated total</span>
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {kes(unit)} per award{addons.length > 0 ? ", before selected extras" : ""}.
              {orderQty > 1
                ? " Quantity discount applied."
                : " Tap a tier below to preview bulk savings."}
            </p>
          </div>

          <section className="mt-6 border-t border-line pt-5">
            <p className="text-xs font-medium tracking-widest text-brass uppercase">
              Step 1 · Size &amp; quantity tier
            </p>
            <h2 className="mt-1 font-display text-2xl">Choose your quantity</h2>

            {product.sized ? (
              <div className="mt-4">
                <p className="mb-2 text-sm font-medium text-ink">Height</p>
                <div className="grid grid-cols-3 gap-2">
                  {SIZES.map((size) => (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSizeId(size.id)}
                      aria-pressed={sizeId === size.id}
                      className={
                        sizeId === size.id
                          ? "min-h-11 rounded-xl border border-ink bg-ink px-3 py-2 text-left text-sm text-cream"
                          : "min-h-11 rounded-xl border border-line bg-cream px-3 py-2 text-left text-sm transition-colors hover:border-brass"
                      }
                    >
                      <span className="block font-medium">{size.label}</span>
                      <span className="block text-xs opacity-80">{size.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-4">
              <p className="text-xs font-medium tracking-wide text-stone uppercase">
                Tap a quantity break to preview unit pricing
              </p>
              <div
                role="group"
                aria-label="Quantity price tiers"
                className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5"
              >
                {QTY_BREAKS.map((quantity) => {
                  const isTier = activePriceBreak === quantity;
                  const tierPrice = unitPrice(
                    product,
                    quantity,
                    product.sized ? sizeId : undefined,
                  );
                  return (
                    <button
                      key={quantity}
                      type="button"
                      disabled={names.length > 1}
                      onClick={() => setQty(quantity)}
                      aria-pressed={isTier}
                      className={cn(
                        "min-h-14 rounded-xl border px-2.5 py-2 text-left transition-colors disabled:opacity-60",
                        isTier
                          ? "border-ink bg-ink text-cream"
                          : "border-line bg-cream text-ink hover:border-brass",
                      )}
                    >
                      <span className="block text-xs opacity-80">
                        {quantity === 50
                          ? "50+ pcs"
                          : `${quantity} ${quantity === 1 ? "pc" : "pcs"}`}
                      </span>
                      <span className="mt-0.5 block whitespace-nowrap text-xs font-semibold tabular-nums sm:text-sm">
                        {kes(tierPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-ink">
                Exact quantity
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={names.length > 1 ? names.length : qty}
                  disabled={names.length > 1}
                  onChange={(e) =>
                    setQty(Math.min(500, Math.max(1, Number.parseInt(e.target.value, 10) || 1)))
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-line bg-cream px-3 tabular-nums disabled:opacity-60"
                />
                {names.length > 1 ? (
                  <span className="mt-1 block text-xs font-normal text-stone">
                    Matched to your {names.length} recipient names below.
                  </span>
                ) : null}
              </label>
            </div>
          </section>

          <div id="engrave" className="mt-8 scroll-mt-24 border-t border-line pt-6">
            <p className="text-xs font-medium tracking-widest text-brass uppercase">
              Step 2 · Live Customization Studio
            </p>
            <h2 className="mt-1 font-display text-2xl">Design engraving, crest &amp; finish</h2>
            <p className="mt-1 mb-4 text-sm text-ink-soft">
              Place typography, scale your emblem inside the Lower Plate zone, choose{" "}
              <strong className="font-medium text-ink">Laser Engraved</strong>,{" "}
              <strong className="font-medium text-ink">Gold Foil Stamp</strong>, or{" "}
              <strong className="font-medium text-ink">Full Color UV</strong>, and export your
              high-res proof.
            </p>

            <div className="hero-obsidian-stage rounded-2xl border border-[#e5bf68]/30 p-4 text-[#fff8eb] shadow-[0_18px_42px_rgb(20_8_10/22%)] sm:p-5">
              {engraving.customPreviewUrl ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img
                    src={engraving.customPreviewUrl}
                    alt={`Custom preview for ${selectedProduct.name}`}
                    className="h-28 w-28 shrink-0 rounded-xl border border-[#e5bf68]/35 bg-white object-contain p-1"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 uppercase">
                      <Check className="size-3" aria-hidden="true" />
                      Studio Design Saved ·{" "}
                      {engraving.customizationPayload?.customization_type ?? "Custom"}
                    </span>
                    <p className="mt-2 font-display text-lg text-[#fff8eb]">
                      {engraving.customSummary || "Custom award artwork"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setStudioOpen(true)}
                        className="brass-sheen inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#c79a32] px-4 text-xs font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
                      >
                        <PenTool className="size-3.5" aria-hidden="true" />
                        Edit in Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEngraving(blankEngraving());
                          setNamesText("");
                        }}
                        className="inline-flex min-h-10 items-center rounded-xl border border-white/20 px-3 text-xs text-[#fff8eb]/80 hover:border-[#e5bf68]"
                      >
                        Clear design
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-[#f2d58e] uppercase">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      Interactive Canvas Studio
                    </p>
                    <p className="mt-1 font-display text-xl text-[#fff8eb]">
                      Drag text, crest logos &amp; alignment on {product.name}
                    </p>
                    <p className="mt-1 text-xs text-[#fff8eb]/75">
                      Opens with Lower Plate guide pre-positioned for trophies &amp; plaques.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStudioOpen(true)}
                    className="brass-sheen inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#c79a32] px-5 text-sm font-semibold text-[#230c0f] shadow-md hover:bg-[#d8ab43]"
                  >
                    <PenTool className="size-4" aria-hidden="true" />
                    Customize in Studio
                  </button>
                </div>
              )}
            </div>
          </div>

          <details
            id="bulk-names-section"
            className="mt-4 rounded-xl border border-line bg-cream p-3.5"
          >
            <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">
              Need multiple recipient names? (
              {names.length > 0 ? `${names.length} added` : "optional"})
            </summary>
            <p className="mt-2 text-xs text-stone">
              One name per line (max 24 characters each). Optional second column after a comma is
              ignored on the piece.
            </p>
            <textarea
              value={namesText}
              onChange={(e) => setNamesText(e.target.value)}
              className="mt-2 min-h-28 w-full rounded-lg border border-line bg-paper p-3 text-sm"
              placeholder={"Amina Hassan\nJames Otieno\nWanjiku Mwangi"}
            />
            {names.length > 0 ? (
              <p className="mt-1.5 text-xs font-medium tabular-nums text-ink">
                {names.length} {names.length === 1 ? "name" : "names"} · quantity updated
                automatically
              </p>
            ) : null}
            {longNames.length > 0 ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-brass-deep">
                {longNames.length} {longNames.length === 1 ? "name exceeds" : "names exceed"} 24
                characters: {longNames.slice(0, 2).join(", ")}
              </p>
            ) : null}
          </details>

          <div className="mt-6 border-t border-line pt-5">
            <p className="text-xs font-medium tracking-widest text-brass uppercase">
              Step 3 · Event date, delivery &amp; extras
            </p>
            <h2 className="mt-1 font-display text-2xl">Plan timing &amp; presentation</h2>
            <p className="mt-1 mb-4 text-sm text-ink-soft">
              Check your event date before checkout so there are no last-minute surprises.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-ink">
              Deliver to
              <select
                value={place}
                onChange={(e) => setPlace(e.target.value as PlaceId)}
                className="mt-1 min-h-11 w-full rounded-xl border border-line bg-cream px-3 font-normal"
              >
                <option value="nairobi">Nairobi delivery</option>
                <option value="upcountry">Upcountry courier</option>
                <option value="pickup">Collect at Park Towers</option>
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Event date
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-line bg-cream px-3 font-normal"
              />
            </label>
            {place === "upcountry" ? (
              <label className="text-sm font-medium text-ink sm:col-span-2">
                Town / County
                <input
                  type="text"
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  placeholder="For example, Nakuru, Mombasa, Eldoret"
                  className="mt-1 min-h-11 w-full rounded-xl border border-line bg-cream px-3 font-normal"
                />
              </label>
            ) : null}
          </div>

          <div
            className={cn(
              "mt-4 rounded-xl border p-3.5 text-sm",
              misses ? "border-brass bg-paper text-ink" : "border-line bg-paper text-ink",
            )}
          >
            <div className="flex items-start gap-2.5">
              {misses ? (
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-brass-deep"
                  aria-hidden="true"
                />
              ) : (
                <CalendarCheck2
                  className="mt-0.5 size-4 shrink-0 text-brass-deep"
                  aria-hidden="true"
                />
              )}
              <div>
                <p>
                  If you approve a proof today, ready by{" "}
                  <strong className="font-semibold">{formatDay(eta)}</strong>.
                </p>
                {misses ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-brass-deep">
                    Your event date is sooner than our standard turnaround. Choose a stocked blank,
                    collect at Park Towers, or{" "}
                    <a
                      href={waLink(
                        `Hi TouchAwards, I need ${selectedProduct.name} (${orderQty} pcs) by ${eventDate}. Can we make it?`,
                      )}
                      className="underline underline-offset-2"
                    >
                      check rush availability on WhatsApp
                    </a>{" "}
                    before paying.
                  </p>
                ) : event ? (
                  <p className="mt-1 text-xs text-ink-soft">
                    On track for your {formatDay(event)} event when proof is approved promptly.
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-2">
            <p className="text-sm font-medium text-ink">Presentation extras (optional)</p>
            {ADDONS.map((addon) => (
              <label
                key={addon.id}
                className={cn(
                  "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                  addons.includes(addon.id)
                    ? "border-ink bg-paper-deep"
                    : "border-line bg-cream hover:border-brass",
                )}
              >
                <input
                  type="checkbox"
                  className="mt-1 accent-(--color-brass)"
                  checked={addons.includes(addon.id)}
                  onChange={() => toggleAddon(addon.id)}
                />
                <span>
                  <span className="block font-medium">
                    {addon.label} · {kes(addon.price)} each
                  </span>
                  <span className="block text-xs text-stone">{addon.detail}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="mt-6 hidden flex-wrap items-center gap-4 lg:flex">
            <Button type="button" onClick={add} className="brass-sheen rounded-xl px-6">
              Add to cart · {kes(total)}
            </Button>
            <p className="inline-flex items-center gap-1.5 text-xs text-stone">
              <ShieldCheck className="size-4 text-brass-deep" aria-hidden="true" />
              No engraving before your proof is approved.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
        <div className="text-sm text-ink-soft">
          <p>Size is approximate; we confirm exact measurements on your proof.</p>
          <p className="mt-2">
            Engraved pieces are made after approval. Returns only if we miss the approved proof.
          </p>
        </div>
      </div>

      <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-40 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs text-stone">
              {orderQty} {orderQty === 1 ? "award" : "awards"} · Ready {formatDay(eta)}
            </p>
            <p className="truncate font-display text-xl tabular-nums">{kes(total)}</p>
          </div>
          <Button
            type="button"
            onClick={add}
            className="brass-sheen min-h-12 shrink-0 rounded-xl px-5"
          >
            Add to cart
          </Button>
        </div>
      </div>

      <div className="mt-12">
        <h2 className="font-display text-2xl">In the same family</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-8 md:grid-cols-3 lg:grid-cols-4">
          {relatedProducts(product, products).map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </div>
      </div>

      {studioOpen ? (
        <LiveCustomizer
          baseImage={active}
          productName={selectedProduct.name}
          materialType={selectedProduct.material}
          initialLines={engraving.lines}
          initialMethod={engraving.brandingMethod}
          initialBulkNames={names}
          onClose={() => setStudioOpen(false)}
        />
      ) : null}
    </div>
  );
}
