import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowUp, FileSpreadsheet, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminCsvImportModal } from "@/components/admin-csv-import";
import { AdminImageUploader } from "@/components/admin-image-uploader";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { AwardPreview } from "@/components/preview";
import { Button } from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import {
  bulkSetAdminCatalogPublish,
  deleteAdminCatalogProduct,
  listAdminCatalog,
  saveAdminCatalogProduct,
} from "@/lib/catalog/functions";
import type { AdminCatalogProduct } from "@/lib/catalog/service.server";
import { materialLabel, type OccasionId, type Product } from "@/lib/catalog";
import { cn, kes } from "@/lib/utils";

type PriceDraft = [string, string, string, string, string];

type CatalogDraft = {
  targetSlug?: string;
  templateSlug?: string;
  slug: string;
  sku: string;
  name: string;
  image: string;
  gallery: string[];
  blurb: string;
  story: string;
  ideal: string;
  occasions: OccasionId[];
  subs: string;
  type: Product["type"];
  material: Product["material"];
  prices: PriceDraft;
  cm: string;
  lead: string;
  lines: 2 | 3;
  plate: Product["plate"];
  ready: boolean;
  kenyan: boolean;
  best: boolean;
  sortOrder: string;
  isPublished: boolean;
};

const priceBreakLabels = ["1 piece", "5 pieces", "10 pieces", "25 pieces", "50 pieces"];
const productFlags: {
  key: "ready" | "kenyan" | "best" | "isPublished";
  label: string;
}[] = [
  { key: "ready", label: "Blank can be prepared quickly" },
  { key: "kenyan", label: "Kenyan-made or Kenyan-inspired" },
  { key: "best", label: "Feature in best sellers" },
  { key: "isPublished", label: "Published in the storefront" },
];

function slugifyName(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function toDraft(product: AdminCatalogProduct, targetSlug = product.slug): CatalogDraft {
  return {
    targetSlug,
    templateSlug: product.slug,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    image: product.image,
    gallery: product.gallery.length > 0 ? [...product.gallery] : [product.image],
    blurb: product.blurb,
    story: product.story,
    ideal: product.ideal,
    occasions: [...product.occasions],
    subs: product.subs.join(", "),
    type: product.type,
    material: product.material,
    prices: [
      String(product.prices[0]),
      String(product.prices[1]),
      String(product.prices[2]),
      String(product.prices[3]),
      String(product.prices[4]),
    ],
    cm: product.cm,
    lead: String(product.lead),
    lines: product.lines,
    plate: { ...product.plate },
    ready: Boolean(product.ready),
    kenyan: Boolean(product.kenyan),
    best: Boolean(product.best),
    sortOrder: String(product.sortOrder),
    isPublished: product.isPublished,
  };
}

function inputClass() {
  return "min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20";
}

export const Route = createFileRoute("/admin/catalog")({
  component: AdminCatalogPage,
  head: () => ({
    meta: [
      { title: "Catalog · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminCatalogPage() {
  const router = useRouter();
  const catalog = useCatalog();
  const { products: publicProducts, source, types, materials, occasions } = catalog;
  const [products, setProducts] = useState<AdminCatalogProduct[]>([]);
  const [draft, setDraft] = useState<CatalogDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [csvOpen, setCsvOpen] = useState(false);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState("");
  const editorRef = useRef<HTMLElement>(null);

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.sku, p.slug, p.material, p.type].join(" ").toLowerCase().includes(q),
    );
  }, [products, query]);

  const scrollToEditor = () => {
    if (window.innerWidth < 1280) {
      window.setTimeout(() => {
        editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    }
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await listAdminCatalog();
      setProducts(rows);
      setDraft((current) => {
        if (!current) return rows[0] ? toDraft(rows[0]) : null;
        const selected = rows.find((product) => product.slug === current.targetSlug);
        return selected ? toDraft(selected) : current;
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The catalog could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function startBlankNew() {
    const starter = products.find((p) => p.isPublished) ?? products[0];
    setDraft({
      targetSlug: undefined,
      templateSlug: starter?.slug,
      slug: "",
      sku: "",
      name: "",
      image: "",
      gallery: [],
      blurb: "Precision-crafted recognition award custom engraved with names and crest.",
      story: "Custom engraved in Nairobi with digital proof approval prior to laser finishing.",
      ideal: "Corporate recognition, school honours & ceremonies",
      occasions: ["corporate"],
      subs: "gala, leadership",
      type: "crystal",
      material: "crystal",
      prices: ["9500", "8800", "8100", "7400", "6800"],
      cm: "about 20 cm",
      lead: "3",
      lines: 3,
      plate: { top: "68%", left: "30%", width: "40%", height: "22%", ink: "ink" },
      ready: true,
      kenyan: false,
      best: false,
      sortOrder: String(products.length),
      isPublished: true,
    });
    scrollToEditor();
  }

  function startNew(template: AdminCatalogProduct) {
    setDraft({
      ...toDraft(template),
      targetSlug: undefined,
      templateSlug: template.slug,
      slug: "",
      sku: "",
      name: `${template.name} (new design)`,
      isPublished: false,
      sortOrder: String(products.length),
    });
    scrollToEditor();
  }

  function updateDraft<K extends keyof CatalogDraft>(key: K, value: CatalogDraft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save() {
    if (!draft) return;
    if (!draft.image && !draft.templateSlug) {
      toast.error("Upload an award photo or pick a starter template first.");
      return;
    }
    setSaving(true);
    try {
      const normalizedGallery =
        draft.gallery.length > 0
          ? Array.from(new Set([draft.image, ...draft.gallery].filter(Boolean)))
          : draft.image
            ? [draft.image]
            : undefined;
      await saveAdminCatalogProduct({
        data: {
          ...(draft.targetSlug ? { targetSlug: draft.targetSlug } : {}),
          ...(!draft.targetSlug && draft.templateSlug ? { templateSlug: draft.templateSlug } : {}),
          slug: draft.slug || slugifyName(draft.name),
          sku: draft.sku,
          name: draft.name,
          ...(draft.image ? { image: draft.image } : {}),
          ...(normalizedGallery ? { gallery: normalizedGallery } : {}),
          blurb: draft.blurb,
          story: draft.story,
          ideal: draft.ideal,
          occasions: draft.occasions,
          subs: draft.subs
            .split(/[,\n]/)
            .map((item) => item.trim())
            .filter(Boolean),
          type: draft.type,
          material: draft.material,
          prices: [
            Number(draft.prices[0]),
            Number(draft.prices[1]),
            Number(draft.prices[2]),
            Number(draft.prices[3]),
            Number(draft.prices[4]),
          ],
          cm: draft.cm,
          lead: Number(draft.lead),
          lines: draft.lines,
          plate: draft.plate,
          ready: draft.ready,
          kenyan: draft.kenyan,
          best: draft.best,
          sortOrder: Number(draft.sortOrder),
          isPublished: draft.isPublished,
        },
      });
      toast.success(
        draft.targetSlug ? "Award product updated." : "New award added to live catalog.",
      );
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The product could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function runBulkPublish(isPublished: boolean) {
    if (!selectedSlugs.length) return;
    setSaving(true);
    try {
      const res = await bulkSetAdminCatalogPublish({
        data: { slugs: selectedSlugs, isPublished },
      });
      toast.success(
        `${res.count} award(s) ${isPublished ? "published to live store" : "hidden from store"}.`,
      );
      setSelectedSlugs([]);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Batch update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(slugToDelete: string) {
    setSaving(true);
    try {
      await deleteAdminCatalogProduct({ data: { slug: slugToDelete } });
      toast.success("Unused award removed from catalog.");
      setConfirmDeleteSlug("");
      setDraft(null);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not delete award.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Catalog · products"
        title="Award catalog"
        subtitle="Add new trophies with custom Supabase photos, configure KES price breaks, engraving plate bounds, and live visibility."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <>
            <button
              type="button"
              onClick={() => setCsvOpen(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold text-ink hover:border-brass"
            >
              <FileSpreadsheet className="size-3.5 text-brass-deep" />
              CSV Import
            </button>
            <button
              type="button"
              onClick={startBlankNew}
              className="brass-sheen inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brass px-4 text-xs font-bold text-[#230c0f] shadow-2xs hover:bg-[#d8ab43]"
            >
              <Plus className="size-3.5" />
              New award
            </button>
            <Link
              to="/admin"
              className="inline-flex min-h-10 items-center rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold hover:border-brass"
            >
              Command Hub
            </Link>
          </>
        }
      />

      {source === "bundled" ? (
        <p className="rounded-2xl border border-brass bg-cream p-4 text-sm text-ink-soft">
          The storefront is using its bundled catalog because no published database catalog is
          available. Changes saved here become live once the database-backed catalog is connected.
        </p>
      ) : null}
      {loading ? <p className="text-sm text-stone">Loading catalog…</p> : null}
      <AdminErrorBanner error={error} />

      {!loading && !error ? (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
          <section id="catalog-list" aria-label="Catalog products">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">{products.length} products</h2>
              <span className="text-xs text-stone">
                {products.filter((product) => product.isPublished).length} published
              </span>
            </div>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by award name or SKU…"
                className="min-h-10 w-full rounded-xl border border-line bg-cream pr-3 pl-9 text-sm text-ink outline-none focus:border-brass"
              />
            </div>
            {selectedSlugs.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brass/50 bg-cream px-3.5 py-2.5 text-xs text-ink shadow-2xs">
                <span className="font-semibold text-brass-deep">
                  {selectedSlugs.length} selected
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void runBulkPublish(true)}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void runBulkPublish(false)}
                    className="rounded-lg border border-line bg-paper px-2.5 py-1 font-medium text-ink hover:border-brass"
                  >
                    Hide
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSlugs([])}
                    className="px-1.5 text-stone hover:text-ink"
                  >
                    Clear
                  </button>
                </div>
              </div>
            ) : null}
            {visibleProducts.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-line bg-cream p-4 text-sm text-ink-soft">
                No matching product records.
              </p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {visibleProducts.map((product) => {
                  const isChecked = selectedSlugs.includes(product.slug);
                  return (
                    <li key={product.slug} className="flex items-stretch gap-2">
                      <label className="flex cursor-pointer items-center px-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          aria-label={`Select ${product.name}`}
                          onChange={(e) => {
                            setSelectedSlugs((curr) =>
                              e.target.checked
                                ? [...curr, product.slug]
                                : curr.filter((s) => s !== product.slug),
                            );
                          }}
                          className="size-4 accent-(--color-brass)"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(toDraft(product));
                          setConfirmDeleteSlug("");
                          scrollToEditor();
                        }}
                        aria-pressed={draft?.targetSlug === product.slug}
                        className={cn(
                          "flex min-h-20 flex-1 items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                          draft?.targetSlug === product.slug
                            ? "border-ink bg-paper-deep"
                            : "border-line bg-cream hover:border-brass",
                        )}
                      >
                        <img
                          src={product.image}
                          alt=""
                          className="size-14 shrink-0 rounded-xl bg-paper-deep object-contain p-1"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{product.name}</span>
                          <span className="mt-1 block text-xs text-ink-soft">
                            {product.sku} · {materialLabel(product.material)} · {product.lead}d ·
                            from {kes(product.prices[0])}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            product.isPublished
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-paper-deep text-ink-soft",
                          )}
                        >
                          {product.isPublished ? "Live" : "Hidden"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {draft ? (
            <section
              ref={editorRef}
              id="catalog-editor"
              aria-label={draft.targetSlug ? "Edit product" : "Create product"}
              className="scroll-mt-20"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl">
                  {draft.targetSlug ? "Edit award" : "Add new award to catalog"}
                </h2>
                <div className="flex items-center gap-2">
                  <a
                    href="#catalog-list"
                    className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-line bg-cream px-3 text-xs font-medium xl:hidden"
                  >
                    <ArrowUp className="size-3.5" /> List
                  </a>
                  {draft.targetSlug ? (
                    <Button
                      variant="ghost"
                      className="rounded-xl"
                      onClick={() => {
                        const template = products.find(
                          (product) => product.slug === draft.targetSlug,
                        );
                        if (template) startNew(template);
                      }}
                    >
                      Duplicate
                    </Button>
                  ) : null}
                </div>
              </div>
              <div className="mt-4 grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-2 sm:p-5">
                <div className="grid gap-4 sm:col-span-2 lg:grid-cols-[1.2fr_0.8fr]">
                  <div>
                    <p className="mb-2 text-sm font-medium text-ink">Photos &amp; gallery</p>
                    <AdminImageUploader
                      primaryUrl={draft.image}
                      galleryUrls={draft.gallery}
                      onChange={(nextPrimary, nextGallery) => {
                        setDraft((current) =>
                          current
                            ? { ...current, image: nextPrimary, gallery: nextGallery }
                            : current,
                        );
                      }}
                    />
                  </div>
                  <div className="rounded-2xl border border-line bg-paper p-3">
                    <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-stone">
                      Live Plate Guide Preview
                    </p>
                    {draft.image ? (
                      <AwardPreview
                        product={{
                          slug: draft.slug || "preview",
                          sku: draft.sku || "AWD",
                          name: draft.name || "Award preview",
                          image: draft.image,
                          gallery: draft.gallery.length ? draft.gallery : [draft.image],
                          blurb: draft.blurb,
                          story: draft.story,
                          ideal: draft.ideal,
                          occasions: draft.occasions,
                          subs: [],
                          type: draft.type,
                          material: draft.material,
                          prices: [
                            Number(draft.prices[0]) || 1000,
                            Number(draft.prices[1]) || 900,
                            Number(draft.prices[2]) || 800,
                            Number(draft.prices[3]) || 700,
                            Number(draft.prices[4]) || 600,
                          ],
                          cm: draft.cm || "about 20 cm",
                          lead: Number(draft.lead) || 3,
                          lines: draft.lines,
                          plate: draft.plate,
                        }}
                        engraving={{
                          lines: ["WAIRIMU KARIUKI", "Sales Excellence", "2026"],
                          font: "classic",
                          logoScale: 1,
                        }}
                        showGuide
                        className="aspect-square rounded-xl"
                      />
                    ) : (
                      <div className="grid aspect-square place-items-center rounded-xl border border-dashed border-line text-xs text-stone">
                        Upload photo to preview plate alignment
                      </div>
                    )}
                  </div>
                </div>
                <label className="grid gap-1.5 text-sm">
                  Product name
                  <input
                    className={inputClass()}
                    value={draft.name}
                    onChange={(event) => {
                      const nextName = event.target.value;
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              name: nextName,
                              ...(!current.targetSlug &&
                              (!current.slug || current.slug === slugifyName(current.name))
                                ? { slug: slugifyName(nextName) }
                                : {}),
                            }
                          : current,
                      );
                    }}
                    maxLength={120}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  SKU
                  <input
                    className={inputClass()}
                    value={draft.sku}
                    onChange={(event) => updateDraft("sku", event.target.value)}
                    maxLength={40}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  URL slug
                  <input
                    className={inputClass()}
                    value={draft.slug}
                    disabled={Boolean(draft.targetSlug)}
                    onChange={(event) => updateDraft("slug", event.target.value)}
                    maxLength={80}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Starter design (optional)
                  <select
                    className={inputClass()}
                    value={draft.templateSlug ?? ""}
                    disabled={Boolean(draft.targetSlug)}
                    onChange={(event) => {
                      const product = products.find((item) => item.slug === event.target.value);
                      if (product && !draft.targetSlug) {
                        setDraft({
                          ...toDraft(product),
                          targetSlug: undefined,
                          templateSlug: product.slug,
                          slug: draft.slug,
                          sku: draft.sku,
                          name: draft.name,
                          image: draft.image || product.image,
                          gallery: draft.gallery.length ? draft.gallery : product.gallery,
                          sortOrder: draft.sortOrder,
                          isPublished: draft.isPublished,
                        });
                      }
                    }}
                  >
                    <option value="">Standalone custom photo</option>
                    {products
                      .filter((product) => product.isPublished)
                      .map((product) => (
                        <option key={product.slug} value={product.slug}>
                          {product.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Short description
                  <input
                    className={inputClass()}
                    value={draft.blurb}
                    onChange={(event) => updateDraft("blurb", event.target.value)}
                    maxLength={220}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Product explanation
                  <textarea
                    className={`${inputClass()} min-h-24 py-2`}
                    value={draft.story}
                    onChange={(event) => updateDraft("story", event.target.value)}
                    maxLength={1200}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Best suited to
                  <input
                    className={inputClass()}
                    value={draft.ideal}
                    onChange={(event) => updateDraft("ideal", event.target.value)}
                    maxLength={300}
                  />
                </label>

                <label className="grid gap-1.5 text-sm">
                  Award type
                  <select
                    className={inputClass()}
                    value={draft.type}
                    onChange={(event) => {
                      const selected = types.find((item) => item.id === event.target.value);
                      if (selected) updateDraft("type", selected.id);
                    }}
                  >
                    {types.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm">
                  Material
                  <select
                    className={inputClass()}
                    value={draft.material}
                    onChange={(event) => {
                      const selected = materials.find((item) => item.id === event.target.value);
                      if (selected) updateDraft("material", selected.id);
                    }}
                  >
                    {materials.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <fieldset className="sm:col-span-2">
                  <legend className="mb-2 text-sm">Occasions</legend>
                  <div className="flex flex-wrap gap-2">
                    {occasions.map((occasion) => {
                      const checked = draft.occasions.includes(occasion.id);
                      return (
                        <label
                          key={occasion.id}
                          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-3 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              updateDraft(
                                "occasions",
                                checked
                                  ? draft.occasions.filter((id) => id !== occasion.id)
                                  : [...draft.occasions, occasion.id],
                              )
                            }
                          />
                          {occasion.short}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Occasion subcategories (comma separated)
                  <input
                    className={inputClass()}
                    value={draft.subs}
                    onChange={(event) => updateDraft("subs", event.target.value)}
                  />
                </label>

                <fieldset className="grid gap-2 sm:col-span-2">
                  <legend className="mb-1 text-sm">Price breaks (KES each)</legend>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {draft.prices.map((price, index) => (
                      <label key={priceBreakLabels[index]} className="grid gap-1 text-xs">
                        {priceBreakLabels[index]}
                        <input
                          type="number"
                          min={1}
                          step={1}
                          className={inputClass()}
                          value={price}
                          onChange={(event) => {
                            const prices: PriceDraft = [
                              draft.prices[0],
                              draft.prices[1],
                              draft.prices[2],
                              draft.prices[3],
                              draft.prices[4],
                            ];
                            prices[index] = event.target.value;
                            updateDraft("prices", prices);
                          }}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="grid gap-1.5 text-sm">
                  Dimensions (cm)
                  <input
                    className={inputClass()}
                    value={draft.cm}
                    onChange={(event) => updateDraft("cm", event.target.value)}
                    placeholder="about 20 cm"
                    maxLength={40}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Engraving lines
                  <select
                    className={inputClass()}
                    value={String(draft.lines)}
                    onChange={(event) => updateDraft("lines", event.target.value === "2" ? 2 : 3)}
                  >
                    <option value="2">2 lines</option>
                    <option value="3">3 lines</option>
                  </select>
                </label>
                <div className="grid gap-2 sm:col-span-2">
                  <span className="text-sm">Engraving plate zone &amp; text contrast</span>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {(
                      [
                        ["top", "Top %"],
                        ["left", "Left %"],
                        ["width", "Width %"],
                        ["height", "Height %"],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="grid gap-1 text-xs text-stone">
                        {label}
                        <input
                          className={inputClass()}
                          value={draft.plate[field] ?? "22%"}
                          onChange={(e) =>
                            updateDraft("plate", { ...draft.plate, [field]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                    <label className="grid gap-1 text-xs text-stone">
                      Ink contrast
                      <select
                        className={inputClass()}
                        value={draft.plate.ink}
                        onChange={(e) =>
                          updateDraft("plate", {
                            ...draft.plate,
                            ink: e.target.value === "paper" ? "paper" : "ink",
                          })
                        }
                      >
                        <option value="ink">Dark etch ink</option>
                        <option value="paper">Light frost ink</option>
                      </select>
                    </label>
                  </div>
                </div>
                <label className="grid gap-1.5 text-sm">
                  Lead time after proof (working days)
                  <input
                    type="number"
                    min={1}
                    max={90}
                    className={inputClass()}
                    value={draft.lead}
                    onChange={(event) => updateDraft("lead", event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Listing order
                  <input
                    type="number"
                    min={0}
                    className={inputClass()}
                    value={draft.sortOrder}
                    onChange={(event) => updateDraft("sortOrder", event.target.value)}
                  />
                </label>
                <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
                  {productFlags.map(({ key, label }) => (
                    <label key={key} className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={draft[key]}
                        onChange={(event) => updateDraft(key, event.target.checked)}
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                  <Button onClick={() => void save()} disabled={saving}>
                    {saving ? "Saving…" : draft.targetSlug ? "Save product" : "Create product"}
                  </Button>
                  {draft.targetSlug && draft.isPublished ? (
                    <Button
                      variant="ghost"
                      onClick={() => updateDraft("isPublished", false)}
                      disabled={saving}
                    >
                      Unpublish
                    </Button>
                  ) : null}
                  {draft.targetSlug ? (
                    confirmDeleteSlug === draft.targetSlug ? (
                      <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs text-red-900">
                        <span>Delete unused award?</span>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleDelete(draft.targetSlug!)}
                          className="rounded bg-red-700 px-2.5 py-1 font-semibold text-white hover:bg-red-800"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug("")}
                          className="px-1 text-stone hover:text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        className="text-red-700 hover:bg-red-50"
                        disabled={saving}
                        onClick={() => setConfirmDeleteSlug(draft.targetSlug!)}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    )
                  ) : null}
                </div>
              </div>
            </section>
          ) : (
            <p className="border border-line bg-cream p-5 text-sm text-ink-soft">
              {products.length
                ? "Choose an award to edit, or refresh the catalog."
                : "There are no products to manage."}
            </p>
          )}
        </div>
      ) : null}

      <p className="mt-6 text-xs text-stone">
        {publicProducts.length} awards are currently available to storefront pages.
      </p>

      {csvOpen ? (
        <AdminCsvImportModal
          onClose={() => setCsvOpen(false)}
          onImported={() => {
            void router.invalidate();
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
}
