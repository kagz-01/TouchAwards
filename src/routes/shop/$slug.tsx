import { createFileRoute, Link } from "@tanstack/react-router";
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
  getProduct,
  materialLabel,
  relatedProducts,
  unitPrice,
  type AddonId,
  type PlaceId,
} from "@/lib/catalog";
import { blankEngraving, useShop } from "@/lib/store";
import { canonicalUrl, serializeJsonLd } from "@/lib/seo";
import { formatDay, kes, readyDate } from "@/lib/utils";

export const Route = createFileRoute("/shop/$slug")({
  loader: ({ params }) => getProduct(params.slug) ?? null,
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
  const addLine = useShop((s) => s.addLine);
  const [photo, setPhoto] = useState(0);
  const [qty, setQty] = useState(1);
  const [sizeId, setSizeId] = useState("classic");
  const [addons, setAddons] = useState<AddonId[]>([]);
  const [place, setPlace] = useState<PlaceId>("nairobi");
  const [eventDate, setEventDate] = useState("");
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
    toast.success(`${selectedProduct.name} added. You still approve a proof before we cut.`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productStructuredData }}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <BackLink to="/shop" label="Back to shop" />
        <p className="text-sm text-stone">SKU {product.sku}</p>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div>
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

        <div>
          <h1 className="font-display text-3xl sm:text-4xl">{product.name}</h1>
          <p className="mt-2 text-ink-soft">{product.story}</p>
          <p className="mt-3 text-sm">Ideal for: {product.ideal}</p>
          <p className="mt-4 font-display text-3xl tabular-nums">
            {kes(unit)} <span className="text-base text-stone">each at {orderQty}</span>
          </p>
          <p className="mt-1 text-sm text-stone">
            {materialLabel(product.material)} ·{" "}
            {product.sized && sizeId !== "classic"
              ? SIZES.find((s) => s.id === sizeId)?.note
              : product.cm}
            {product.ready ? " · blank in stock" : ""}
            {product.kenyan ? " · Kenyan in spirit" : ""}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-stone">
                <tr>
                  {QTY_BREAKS.map((q) => (
                    <th key={q} className="py-1 pr-3 font-medium">
                      {q === 50 ? "50+" : q}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="tabular-nums">
                  {QTY_BREAKS.map((q) => (
                    <td key={q} className="py-1 pr-3">
                      {kes(unitPrice(product, q, product.sized ? sizeId : undefined))}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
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
            <h2 className="font-display text-2xl">Engrave this</h2>
            <p className="mt-1 mb-4 text-sm text-ink-soft">
              Please re-read each name. The picture updates as you type. A formal proof still comes
              before we produce.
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

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              Quantity
              <input
                type="number"
                min={1}
                max={500}
                value={names.length > 1 ? names.length : qty}
                disabled={names.length > 1}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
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

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button type="button" onClick={add}>
              Add {kes(total)}
            </Button>
            <p className="text-xs text-stone">
              Free proof · You approve before we produce · M-Pesa at checkout
            </p>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
        <div className="text-sm text-ink-soft">
          <p>
            About {product.cm} on the classic size. We confirm millimetres on the proof, not in the
            advert.
          </p>
          <p className="mt-2">
            Engraved pieces are made after approval. Returns only if we miss the approved proof.
          </p>
        </div>
      </div>

      <div className="mt-12">
        <h2 className="font-display text-2xl">In the same family</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-8 md:grid-cols-3 lg:grid-cols-4">
          {relatedProducts(product).map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
