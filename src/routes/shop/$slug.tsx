import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { EngraveFields } from "@/components/engrave";
import { AwardPreview } from "@/components/preview";
import { ProductCard } from "@/components/product-card";
import { BackLink, Button } from "@/components/ui";
import { BRAND } from "@/lib/brand";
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
import { blankEngraving, useShop } from "@/lib/store";
import { canonicalUrl, serializeJsonLd } from "@/lib/seo";
import { formatDay, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/shop/$slug")({
  loader: async ({ params }) => {
    const catalog = await getPublicCatalog();
    return catalog.products.find((product) => product.slug === params.slug || product.legacySlug === params.slug) ?? null;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} | TouchAwards` },
          {
            name: "description",
            content: `Shop the ${loaderData.name} in Nairobi. Compare quantity pricing, explore engraving options and check delivery timing for your event.`,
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
  const addLine = useShop((s) => s.addLine);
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

  useEffect(() => {
    setPhoto(0);
    setQty(1);
    setSizeId("classic");
    setAddons([]);
    setEngraving(blankEngraving());
    setNamesText("");
    if (window.location.hash === "#engrave") {
      document.getElementById("engrave")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [product?.slug]);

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
  const orderQty = names.length > 1 ? names.length : qty;
  const unit = unitPrice(selectedProduct, orderQty, selectedProduct.sized ? sizeId : undefined);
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
    if (!engraving.lines[0].trim() && names.length === 0) {
      toast.error("Add the recipient’s name, or a list of names.");
      document.getElementById("engrave")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    addLine({
      slug: selectedProduct.slug,
      qty: orderQty,
      sizeId: selectedProduct.sized ? sizeId : undefined,
      engraving: {
        ...engraving,
        brandingMethod: getBrandingMethod(selectedProduct, engraving.brandingMethod)?.id,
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
    <div className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productStructuredData }}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <BackLink to="/shop" label="Back to shop" />
        <p className="text-sm text-stone">SKU {product.sku}</p>
      </div>
      <div className="mt-4 grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="min-w-0">
          <AwardPreview
            product={previewProduct}
            engraving={engraving}
            name={shownName}
            className="aspect-square sm:aspect-4/5"
          />
          {names.length > 1 ? (
            <div className="mt-3 flex items-center justify-between text-sm">
              <button
                type="button"
                className="min-h-11 px-2 underline"
                onClick={() => setNameIndex((i) => (i - 1 + names.length) % names.length)}
              >
                Previous name
              </button>
              <span className="text-stone tabular-nums">
                {Math.min(nameIndex, names.length - 1) + 1} of {names.length}
              </span>
              <button
                type="button"
                className="min-h-11 px-2 underline"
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
                  className={index === photo ? "border border-ink" : "border border-transparent"}
                >
                  <img src={src} alt="" className="h-20 w-16 object-contain bg-paper-deep" />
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
            <div className="rounded-lg border border-line bg-cream px-3 py-2">
              <dt className="text-xs text-stone">Material</dt>
              <dd className="mt-0.5 font-medium">{materialLabel(product.material)}</dd>
            </div>
            <div className="rounded-lg border border-line bg-cream px-3 py-2">
              <dt className="text-xs text-stone">Approx. size</dt>
              <dd className="mt-0.5 font-medium">{product.cm}</dd>
            </div>
            <div className="rounded-lg border border-line bg-cream px-3 py-2">
              <dt className="text-xs text-stone">Engraving</dt>
              <dd className="mt-0.5 font-medium">Preview, then approve proof</dd>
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

          <div className="mt-5 rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-medium tracking-wide text-stone uppercase">
              Your estimate · {orderQty} {orderQty === 1 ? "award" : "awards"}
            </p>
            <p className="mt-1 font-display text-3xl tabular-nums">
              {kes(total)} <span className="font-sans text-sm text-stone">estimated total</span>
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {kes(unit)} per award{addons.length > 0 ? ", before selected extras" : ""}.
              {orderQty > 1 ? " Quantity pricing is included." : " Save on larger quantities."}
            </p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium tracking-wide text-stone uppercase">
              Price per award by quantity
            </p>
            <div
              role="group"
              aria-label="Quantity prices"
              className="-mx-4 mt-2 w-[calc(100%+2rem)] overflow-x-auto px-4 pb-1 sm:hidden"
            >
              <div className="flex w-max gap-2">
                {QTY_BREAKS.map((quantity) => (
                  <div
                    key={quantity}
                    aria-current={activePriceBreak === quantity ? "true" : undefined}
                    className={
                      activePriceBreak === quantity
                        ? "min-w-20 rounded-lg border border-ink bg-ink px-3 py-2 text-cream"
                        : "min-w-20 rounded-lg border border-line bg-cream px-3 py-2"
                    }
                  >
                    <p className="text-xs">{quantity === 50 ? "50+" : quantity}</p>
                    <p className="mt-1 whitespace-nowrap text-xs font-medium tabular-nums">
                      {kes(unitPrice(product, quantity, product.sized ? sizeId : undefined))}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  Price per award by order quantity in Kenyan shillings
                </caption>
                <thead className="text-stone">
                  <tr>
                    {QTY_BREAKS.map((quantity) => (
                      <th key={quantity} scope="col" className="py-1 pr-3 font-medium">
                        {quantity === 50 ? "50+" : quantity}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="tabular-nums">
                    {QTY_BREAKS.map((quantity) => (
                      <td key={quantity} className="py-1 pr-3">
                        {kes(unitPrice(product, quantity, product.sized ? sizeId : undefined))}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {product.sized ? (
            <div className="mt-5">
              <p className="mb-2 text-sm">Height</p>
              <div className="grid grid-cols-3 gap-2">
                {SIZES.map((size) => (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => setSizeId(size.id)}
                    aria-pressed={sizeId === size.id}
                    className={
                      sizeId === size.id
                        ? "min-h-11 border border-ink bg-ink px-3 text-left text-sm text-cream"
                        : "min-h-11 border border-line px-3 text-left text-sm"
                    }
                  >
                    <span className="block">{size.label}</span>
                    <span className="block text-xs opacity-80">{size.note}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div id="engrave" className="mt-8 scroll-mt-24 border-t border-line pt-6">
            <p className="text-xs font-medium tracking-widest text-brass uppercase">
              Step 1 · Personalise
            </p>
            <h2 className="mt-1 font-display text-2xl">Add your engraving</h2>
            <p className="mt-1 mb-4 text-sm text-ink-soft">
              Preview the wording here. We’ll send a separate proof for you to approve before we
              engrave.
            </p>
            <EngraveFields product={product} value={engraving} onChange={setEngraving} />
          </div>

          <details className="mt-4 border border-line p-3">
            <summary className="min-h-11 cursor-pointer text-sm">A list of names instead</summary>
            <p className="mt-2 text-xs text-stone">
              One name per line. Optional second column for your own notes, ignored on the piece.
              Line two and three stay shared.
            </p>
            <textarea
              value={namesText}
              onChange={(e) => setNamesText(e.target.value)}
              className="mt-2 min-h-28 w-full border border-line bg-cream p-3 text-sm"
              placeholder={"Amina Hassan\nJames Otieno\nWanjiku Mwangi"}
            />
            {names.length > 0 ? (
              <p className="mt-1 text-sm tabular-nums">{names.length} names</p>
            ) : null}
          </details>

          <div className="mt-6 border-t border-line pt-5">
            <p className="text-xs font-medium tracking-widest text-brass uppercase">
              Step 2 · Quantity & delivery
            </p>
            <h2 className="mt-1 font-display text-2xl">Plan your order</h2>
            <p className="mt-1 mb-4 text-sm text-ink-soft">
              Choose how many you need and where to receive them. We’ll confirm timing against your
              event date.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              Quantity
              <input
                type="number"
                min={1}
                max={500}
                value={names.length > 1 ? names.length : qty}
                disabled={names.length > 1}
                onChange={(e) =>
                  setQty(Math.min(500, Math.max(1, Number.parseInt(e.target.value, 10) || 1)))
                }
                className="mt-1 min-h-11 w-full border border-line bg-cream px-3 tabular-nums disabled:opacity-60"
              />
            </label>
            <label className="text-sm">
              Deliver to
              <select
                value={place}
                onChange={(e) => setPlace(e.target.value as PlaceId)}
                className="mt-1 min-h-11 w-full border border-line bg-cream px-3"
              >
                <option value="nairobi">Nairobi</option>
                <option value="upcountry">Upcountry</option>
                <option value="pickup">Collect at Park Towers</option>
              </select>
            </label>
            {place === "upcountry" ? (
              <label className="text-sm">
                Town
                <input
                  type="text"
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  placeholder="For example, Nakuru"
                  className="mt-1 min-h-11 w-full border border-line bg-cream px-3"
                />
              </label>
            ) : null}
            <label className="text-sm sm:col-span-2">
              Event date
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 min-h-11 w-full border border-line bg-cream px-3"
              />
            </label>
          </div>
          <p className="mt-3 text-sm">
            If you approve a proof today, this can be with you by{" "}
            <strong className="font-medium">{formatDay(eta)}</strong>.
          </p>
          {misses ? (
            <p className="mt-2 text-sm text-brass-deep">
              That event is before we can honestly deliver. Choose a stocked blank, collect in
              Nairobi, or talk to us before you pay.
            </p>
          ) : null}

          <div className="mt-5 grid gap-2">
            {ADDONS.map((addon) => (
              <label
                key={addon.id}
                className="flex min-h-11 items-start gap-3 border border-line px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={addons.includes(addon.id)}
                  onChange={() => toggleAddon(addon.id)}
                />
                <span>
                  <span className="block">
                    {addon.label} · {kes(addon.price)} each
                  </span>
                  <span className="block text-stone">{addon.detail}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="mt-6 hidden flex-wrap items-center gap-4 lg:flex">
            <Button type="button" onClick={add}>
              Add {kes(total)}
            </Button>
            <p className="text-xs text-stone">No engraving before your proof is approved.</p>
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

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/8%)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-stone">Estimated total</p>
            <p className="truncate font-display text-xl tabular-nums">{kes(total)}</p>
          </div>
          <Button type="button" onClick={add} className="min-h-12 shrink-0 px-4">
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
    </div>
  );
}
