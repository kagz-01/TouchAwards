import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
  BarChart2,
  CheckSquare,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Package,
  PenTool,
  Plus,
  Save,
  Search,
  Table2,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminCsvImportModal } from "@/components/admin-csv-import";
import { AdminImageUploader } from "@/components/admin-image-uploader";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { AwardPreview } from "@/components/preview";
import { useCatalog } from "@/lib/catalog/context";
import {
  bulkSetAdminCatalogPublish,
  deleteAdminCatalogProduct,
  listAdminCatalog,
  saveAdminCatalogProduct,
} from "@/lib/catalog/functions";
import type { AdminCatalogProduct } from "@/lib/catalog/service.server";
import { materialLabel, typeLabel, type OccasionId, type Product } from "@/lib/catalog";
import { cn, kes } from "@/lib/utils";

type PriceDraft = [string, string, string, string, string];
type EditorTab = "basic" | "pricing" | "media" | "specs" | "plate" | "seo";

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
  tags: string[];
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

type InlineRowDraft = {
  price: string;
  lead: string;
  type: Product["type"];
  ready: boolean;
  isPublished: boolean;
};

const PRICE_BREAK_LABELS = ["1 pc", "5+ pcs", "10+ pcs", "25+ pcs", "50+ pcs"];
const PRICE_DISCOUNT_FACTORS = [1, 0.92, 0.85, 0.78, 0.7] as const;

const MODAL_TABS: { key: EditorTab; label: string; icon: typeof Tag }[] = [
  { key: "basic", label: "Basic", icon: Tag },
  { key: "pricing", label: "Pricing", icon: BarChart2 },
  { key: "media", label: "Media", icon: ImageIcon },
  { key: "specs", label: "Specs & Stock", icon: Package },
  { key: "plate", label: "Plate Zone", icon: PenTool },
  { key: "seo", label: "SEO & Fit", icon: Globe },
];

const PLATE_PRESETS: { label: string; plate: Partial<Product["plate"]> }[] = [
  { label: "Lower Plate", plate: { top: "68%", left: "30%", width: "40%", height: "22%" } },
  { label: "Center Crest", plate: { top: "36%", left: "26%", width: "48%", height: "28%" } },
  { label: "Wide Banner", plate: { top: "64%", left: "18%", width: "64%", height: "24%" } },
];

function slugifyName(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function autoBreakPrices(base: number): PriceDraft {
  const safe = Math.max(100, Math.round(base || 0));
  return PRICE_DISCOUNT_FACTORS.map((f) => String(Math.round((safe * f) / 50) * 50)) as PriceDraft;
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
    tags: [...product.subs],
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

const fieldCls =
  "surface-soft w-full rounded-xl border border-line/75 px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-brass min-h-[42px]";

export const Route = createFileRoute("/admin/catalog")({
  component: AdminCatalogPage,
  head: () => ({
    meta: [
      { title: "Products Catalog · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminCatalogPage() {
  const router = useRouter();
  const catalog = useCatalog();
  const { products: publicProducts, source, types, materials, occasions } = catalog;

  const [products, setProducts] = useState<AdminCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Search & filters
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [occasionFilter, setOccasionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [stockFilter, setStockFilter] = useState<"all" | "ready" | "made">("all");

  // Selection, inline edits & modal
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, InlineRowDraft>>({});
  const [inlineSavingSlug, setInlineSavingSlug] = useState("");
  const [draft, setDraft] = useState<CatalogDraft | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>("basic");
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState("");
  const [csvOpen, setCsvOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await listAdminCatalog();
      setProducts(rows);
      setInlineDrafts(
        Object.fromEntries(
          rows.map((p) => [
            p.slug,
            {
              price: String(p.prices[0]),
              lead: String(p.lead),
              type: p.type,
              ready: Boolean(p.ready),
              isPublished: p.isPublished,
            },
          ]),
        ),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The catalog could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.type !== categoryFilter) return false;
      if (occasionFilter !== "all" && !p.occasions.includes(occasionFilter as OccasionId)) {
        return false;
      }
      if (statusFilter === "published" && !p.isPublished) return false;
      if (statusFilter === "draft" && p.isPublished) return false;
      if (stockFilter === "ready" && !p.ready) return false;
      if (stockFilter === "made" && p.ready) return false;
      if (q) {
        const hay = [p.name, p.sku, p.slug, p.material, typeLabel(p.type), ...p.subs]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, query, categoryFilter, occasionFilter, statusFilter, stockFilter]);

  function toggleSelect(slug: string) {
    setSelectedSlugs((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
    );
  }

  function openCreate() {
    const starter = products.find((p) => p.isPublished) ?? products[0];
    setDraft({
      targetSlug: undefined,
      templateSlug: starter?.slug,
      slug: "",
      sku: "",
      name: "",
      image: "",
      gallery: [],
      blurb: "Precision-crafted award custom engraved with names and crest.",
      story:
        "Precision-crafted recognition award designed to honour outstanding achievement with digital proof approval prior to engraving.",
      ideal: "Corporate recognition, school honours & ceremonies",
      occasions: ["corporate"],
      tags: ["recognition", "engraved"],
      type: categoryFilter !== "all" ? (categoryFilter as Product["type"]) : "crystal",
      material: "crystal",
      prices: ["9500", "8750", "8100", "7400", "6650"],
      cm: "about 20 cm",
      lead: "3",
      lines: 3,
      plate: { top: "68%", left: "30%", width: "40%", height: "22%", ink: "ink" },
      ready: true,
      kenyan: false,
      best: false,
      sortOrder: String(products.length * 10),
      isPublished: true,
    });
    setActiveTab("basic");
    setTagInput("");
    setConfirmDeleteSlug("");
  }

  function openEdit(product: AdminCatalogProduct) {
    setDraft(toDraft(product));
    setActiveTab("basic");
    setTagInput("");
    setConfirmDeleteSlug("");
  }

  function duplicateDraft() {
    if (!draft) return;
    setDraft({
      ...draft,
      targetSlug: undefined,
      templateSlug: draft.targetSlug ?? draft.templateSlug,
      slug: "",
      sku: "",
      name: `${draft.name} (Copy)`,
      isPublished: false,
      sortOrder: String(products.length * 10),
    });
    setActiveTab("basic");
    toast.info("Duplicated into a new draft award.");
  }

  function updateDraft<K extends keyof CatalogDraft>(key: K, value: CatalogDraft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  function addTag() {
    const clean = tagInput.trim().toLowerCase();
    if (!clean || !draft) return;
    if (!draft.tags.includes(clean)) {
      updateDraft("tags", [...draft.tags, clean]);
    }
    setTagInput("");
  }

  async function saveModal() {
    if (!draft) return;
    if (!draft.image && !draft.templateSlug) {
      toast.error("Upload an award photo in Media or pick a starter layout first.");
      setActiveTab("media");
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
          subs: draft.tags,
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
      toast.success(draft.targetSlug ? "Award updated cleanly." : "New award added to catalog.");
      setDraft(null);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not save award.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleQuickPublish(product: AdminCatalogProduct) {
    try {
      await bulkSetAdminCatalogPublish({
        data: { slugs: [product.slug], isPublished: !product.isPublished },
      });
      toast.success(
        `${product.name} ${product.isPublished ? "hidden from store" : "published live"}.`,
      );
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Visibility update failed.");
    }
  }

  async function saveInlineRow(product: AdminCatalogProduct) {
    const row = inlineDrafts[product.slug];
    if (!row) return;
    setInlineSavingSlug(product.slug);
    try {
      const nextBase = Math.max(100, Number(row.price) || product.prices[0]);
      const baseChanged = nextBase !== product.prices[0];
      const nextPrices: [number, number, number, number, number] = baseChanged
        ? (autoBreakPrices(nextBase).map(Number) as [number, number, number, number, number])
        : product.prices;

      await saveAdminCatalogProduct({
        data: {
          targetSlug: product.slug,
          slug: product.slug,
          sku: product.sku,
          name: product.name,
          image: product.image,
          gallery: product.gallery.length ? product.gallery : [product.image],
          blurb: product.blurb,
          story: product.story,
          ideal: product.ideal,
          occasions: product.occasions,
          subs: product.subs,
          type: row.type,
          material: product.material,
          prices: nextPrices,
          cm: product.cm,
          lead: Math.max(1, Math.min(90, Number(row.lead) || product.lead)),
          lines: product.lines,
          plate: product.plate,
          ready: row.ready,
          kenyan: Boolean(product.kenyan),
          best: Boolean(product.best),
          sortOrder: product.sortOrder,
          isPublished: row.isPublished,
        },
      });
      toast.success(`Saved ${product.name}`);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Quick save failed.");
    } finally {
      setInlineSavingSlug("");
    }
  }

  async function runBulkPublish(isPublished: boolean) {
    if (!selectedSlugs.length) return;
    setBulkBusy(true);
    try {
      const res = await bulkSetAdminCatalogPublish({
        data: { slugs: selectedSlugs, isPublished },
      });
      toast.success(`${res.count} award(s) ${isPublished ? "published live" : "moved to draft"}.`);
      setSelectedSlugs([]);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Bulk update failed.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleDelete(slugToDelete: string) {
    setSaving(true);
    try {
      await deleteAdminCatalogProduct({ data: { slug: slugToDelete } });
      toast.success("Award deleted from catalog.");
      setConfirmDeleteSlug("");
      if (draft?.targetSlug === slugToDelete) setDraft(null);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not delete award.");
    } finally {
      setSaving(false);
    }
  }

  const previewProduct: Product | null = draft
    ? {
        slug: draft.slug || "preview-award",
        sku: draft.sku || "SKU",
        name: draft.name || "Untitled award",
        image:
          draft.image ||
          publicProducts.find((p) => p.slug === draft.templateSlug)?.image ||
          publicProducts[0]?.image ||
          "/products/AWD-001.webp",
        gallery: draft.gallery.length
          ? draft.gallery
          : [draft.image || publicProducts[0]?.image || "/products/AWD-001.webp"],
        blurb: draft.blurb,
        story: draft.story,
        ideal: draft.ideal,
        occasions: draft.occasions.length ? draft.occasions : ["corporate"],
        subs: draft.tags,
        type: draft.type,
        material: draft.material,
        prices: [
          Number(draft.prices[0]) || 1000,
          Number(draft.prices[1]) || 900,
          Number(draft.prices[2]) || 850,
          Number(draft.prices[3]) || 800,
          Number(draft.prices[4]) || 750,
        ],
        cm: draft.cm || "about 20 cm",
        lead: Number(draft.lead) || 3,
        lines: draft.lines,
        plate: draft.plate,
        ready: draft.ready,
        kenyan: draft.kenyan,
        best: draft.best,
      }
    : null;

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Catalog · Products & Categories"
        title="Products Catalog"
        subtitle={`${products.length} award(s) — quick inline pricing & stock, multi-category organisation & direct photo uploads`}
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="surface-card flex rounded-xl border border-line/75 p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                  viewMode === "grid" ? "bg-[#1b0d0f] text-[#fff8eb]" : "text-stone hover:text-ink",
                )}
              >
                <LayoutGrid className="size-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                  viewMode === "table"
                    ? "bg-[#1b0d0f] text-[#fff8eb]"
                    : "text-stone hover:text-ink",
                )}
              >
                <Table2 className="size-3.5" />
                Quick-Edit
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCsvOpen(true)}
              className="surface-card inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line/75 px-3.5 text-xs font-bold text-ink shadow-2xs transition-colors hover:border-brass"
            >
              <FileSpreadsheet className="size-4 text-brass-deep" />
              Bulk CSV Import
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-ink-soft"
            >
              <Plus className="size-4" />
              Add Award
            </button>
          </div>
        }
      />

      {source === "bundled" ? (
        <p className="surface-card rounded-2xl border border-brass/40 px-4 py-3 text-sm text-ink-soft shadow-2xs">
          Serving bundled catalog locally until PostgreSQL catalog connection is active.
        </p>
      ) : null}
      <AdminErrorBanner error={error} />

      {/* Search + Clean Dropdown Filters */}
      <div className="flex flex-wrap gap-2.5 sm:gap-3">
        <div className="relative w-full sm:min-w-[240px] sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search awards, SKU, slug…"
            className="surface-card min-h-[42px] w-full rounded-xl border border-line/75 pr-4 pl-10 text-sm text-ink shadow-2xs outline-none focus:border-brass"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by award category"
          className="surface-card min-h-[42px] flex-1 rounded-xl border border-line/75 px-3 text-xs font-medium text-ink shadow-2xs outline-none focus:border-brass sm:flex-none sm:text-sm"
        >
          <option value="all">All Categories</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={occasionFilter}
          onChange={(e) => setOccasionFilter(e.target.value)}
          aria-label="Filter by occasion"
          className="surface-card min-h-[42px] flex-1 rounded-xl border border-line/75 px-3 text-xs font-medium text-ink shadow-2xs outline-none focus:border-brass sm:flex-none sm:text-sm"
        >
          <option value="all">All Occasions</option>
          {occasions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.short}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | "published" | "draft")}
          aria-label="Filter by publish status"
          className="surface-card min-h-[42px] rounded-xl border border-line/75 px-3 text-xs font-medium text-ink shadow-2xs outline-none focus:border-brass sm:text-sm"
        >
          <option value="all">All Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as "all" | "ready" | "made")}
          aria-label="Filter by blank stock"
          className="surface-card min-h-[42px] rounded-xl border border-line/75 px-3 text-xs font-medium text-ink shadow-2xs outline-none focus:border-brass sm:text-sm"
        >
          <option value="all">Any Stock</option>
          <option value="ready">Stocked Blanks</option>
          <option value="made">Made to Order</option>
        </select>
      </div>

      {/* Obsidian Bulk Action Bar */}
      {selectedSlugs.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1b0d0f] p-3 text-[#fff8eb] shadow-md">
          <span className="flex items-center gap-2 text-xs font-bold">
            <CheckSquare className="size-4 text-[#f2d58e]" />
            {selectedSlugs.length} award(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void runBulkPublish(true)}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Publish
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void runBulkPublish(false)}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              Set Draft
            </button>
            <button
              type="button"
              onClick={() => setSelectedSlugs(visibleProducts.map((p) => p.slug))}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20"
            >
              Select All ({visibleProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedSlugs([])}
              className="px-2.5 py-1.5 text-xs text-white/70 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {/* Content Area: Grid vs Quick-Edit Table */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="surface-card h-72 animate-pulse rounded-2xl border border-line/50"
            />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="surface-card rounded-2xl border border-line/65 py-14 text-center shadow-2xs">
          <Package className="mx-auto mb-3 size-12 text-line" />
          <p className="font-display text-xl text-ink">No matching awards</p>
          <p className="mt-1 text-sm text-stone">
            Try clearing search filters or add a new item to this category.
          </p>
        </div>
      ) : viewMode === "table" ? (
        <>
          {/* Mobile Quick-Edit Cards */}
          <div className="space-y-3 md:hidden">
            {visibleProducts.map((p) => {
              const row = inlineDrafts[p.slug] ?? {
                price: String(p.prices[0]),
                lead: String(p.lead),
                type: p.type,
                ready: Boolean(p.ready),
                isPublished: p.isPublished,
              };
              return (
                <div
                  key={p.slug}
                  className="surface-card space-y-3 rounded-2xl border border-line/65 p-4 shadow-2xs"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedSlugs.includes(p.slug)}
                      onChange={() => toggleSelect(p.slug)}
                      className="mt-1 size-4 accent-burgundy"
                    />
                    <div className="size-12 shrink-0 overflow-hidden rounded-xl border border-line/40 bg-paper">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="h-full w-full object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-ink">{p.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-stone">{p.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setInlineDrafts((prev) => ({
                          ...prev,
                          [p.slug]: { ...row, ready: !row.ready },
                        }))
                      }
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
                        row.ready
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-100 text-stone-600",
                      )}
                    >
                      {row.ready ? "Blank Stock" : "Made to Order"}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-stone uppercase">
                        1-pc Price (KSh)
                      </label>
                      <input
                        type="number"
                        value={row.price}
                        onChange={(e) =>
                          setInlineDrafts((prev) => ({
                            ...prev,
                            [p.slug]: { ...row, price: e.target.value },
                          }))
                        }
                        className="min-h-10 w-full rounded-xl border border-line/75 px-2.5 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-bold text-stone uppercase">
                        Lead Days
                      </label>
                      <input
                        type="number"
                        value={row.lead}
                        onChange={(e) =>
                          setInlineDrafts((prev) => ({
                            ...prev,
                            [p.slug]: { ...row, lead: e.target.value },
                          }))
                        }
                        className="min-h-10 w-full rounded-xl border border-line/75 px-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={row.isPublished ? "published" : "draft"}
                      onChange={(e) =>
                        setInlineDrafts((prev) => ({
                          ...prev,
                          [p.slug]: { ...row, isPublished: e.target.value === "published" },
                        }))
                      }
                      className="surface-card min-h-10 rounded-xl border border-line/75 px-2.5 text-xs text-ink"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                    <button
                      type="button"
                      disabled={inlineSavingSlug === p.slug}
                      onClick={() => void saveInlineRow(p)}
                      className="min-h-10 flex-1 rounded-xl bg-[#1b0d0f] px-3 text-xs font-bold text-cream hover:bg-burgundy"
                    >
                      {inlineSavingSlug === p.slug ? "Saving…" : "Save Row"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-line bg-paper px-3 text-xs font-semibold text-ink"
                    >
                      <Edit2 className="size-3.5" />
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Quick-Edit Table */}
          <div className="surface-card hidden overflow-x-auto rounded-2xl border border-line/65 shadow-2xs md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="surface-soft border-b border-line/60 text-left text-[11px] font-bold tracking-wider text-stone uppercase">
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={
                        visibleProducts.length > 0 &&
                        visibleProducts.every((p) => selectedSlugs.includes(p.slug))
                      }
                      onChange={(e) =>
                        setSelectedSlugs(e.target.checked ? visibleProducts.map((p) => p.slug) : [])
                      }
                      aria-label="Select all visible awards"
                      className="accent-burgundy"
                    />
                  </th>
                  <th className="px-3 py-3">Award</th>
                  <th className="w-40 px-3 py-3">Category</th>
                  <th className="w-28 px-3 py-3">1-pc (KSh)</th>
                  <th className="w-20 px-3 py-3">Lead (d)</th>
                  <th className="w-28 px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-center">Blanks</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {visibleProducts.map((p) => {
                  const row = inlineDrafts[p.slug] ?? {
                    price: String(p.prices[0]),
                    lead: String(p.lead),
                    type: p.type,
                    ready: Boolean(p.ready),
                    isPublished: p.isPublished,
                  };
                  return (
                    <tr key={p.slug} className="hover:bg-[#fbf7ef]/60">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={selectedSlugs.includes(p.slug)}
                          onChange={() => toggleSelect(p.slug)}
                          className="accent-burgundy"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex min-w-[200px] items-center gap-2.5">
                          <div className="size-10 shrink-0 overflow-hidden rounded-lg border border-line/40 bg-paper">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="h-full w-full object-contain p-0.5"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate font-semibold text-ink">
                              {p.name}
                            </p>
                            <p className="font-mono text-[11px] text-stone">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={row.type}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [p.slug]: { ...row, type: e.target.value as Product["type"] },
                            }))
                          }
                          className="surface-card w-full rounded-lg border border-line/75 px-2 py-1 text-xs text-ink"
                        >
                          {types.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          value={row.price}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [p.slug]: { ...row, price: e.target.value },
                            }))
                          }
                          className="w-24 rounded-lg border border-line/75 px-2 py-1 text-xs font-bold tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={row.lead}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [p.slug]: { ...row, lead: e.target.value },
                            }))
                          }
                          className="w-16 rounded-lg border border-line/75 px-2 py-1 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={row.isPublished ? "published" : "draft"}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [p.slug]: { ...row, isPublished: e.target.value === "published" },
                            }))
                          }
                          className="surface-card rounded-lg border border-line/75 px-2 py-1 text-xs text-ink"
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                        </select>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [p.slug]: { ...row, ready: !row.ready },
                            }))
                          }
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
                            row.ready
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-stone-100 text-stone-600",
                          )}
                        >
                          {row.ready ? "Stocked" : "Bespoke"}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={inlineSavingSlug === p.slug}
                            onClick={() => void saveInlineRow(p)}
                            className="rounded-lg bg-[#1b0d0f] px-2.5 py-1 text-xs font-bold text-cream hover:bg-burgundy"
                          >
                            {inlineSavingSlug === p.slug ? "…" : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="rounded-lg border border-line/70 bg-paper p-1.5 text-ink hover:border-brass"
                            title="Open Full Editor"
                          >
                            <Edit2 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlug(p.slug)}
                            className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                            title="Delete award"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* Clean 3-Column Products Catalog Grid */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product) => (
            <div
              key={product.slug}
              className="surface-card overflow-hidden rounded-2xl border border-line/65 transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3] border-b border-line/40 bg-white">
                <input
                  type="checkbox"
                  checked={selectedSlugs.includes(product.slug)}
                  onChange={() => toggleSelect(product.slug)}
                  aria-label={`Select ${product.name}`}
                  className="absolute top-3 left-3 z-10 size-4 cursor-pointer rounded accent-burgundy"
                />
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  className="h-full w-full object-contain p-3"
                />
                <button
                  type="button"
                  onClick={() => void toggleQuickPublish(product)}
                  title={
                    product.isPublished
                      ? "Published — click to hide from storefront"
                      : "Draft — click to publish live"
                  }
                  className={cn(
                    "absolute top-3 right-3 grid size-8 place-items-center rounded-full shadow-xs transition-colors",
                    product.isPublished
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-stone-200 text-stone-700 hover:bg-stone-300",
                  )}
                >
                  {product.isPublished ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </button>
                {!product.isPublished ? (
                  <span className="absolute bottom-2.5 left-3 rounded-lg bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                    Draft
                  </span>
                ) : product.ready ? (
                  <span className="absolute bottom-2.5 left-3 rounded-lg bg-[#c79a32]/90 px-2 py-0.5 text-[10px] font-semibold text-[#230c0f]">
                    Stocked blank
                  </span>
                ) : null}
              </div>

              <div className="p-4">
                <h3 className="truncate font-semibold text-sm text-ink">{product.name}</h3>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-brass-deep tabular-nums">
                    {kes(product.prices[0])}
                  </span>
                  <span className="text-xs text-stone tabular-nums">
                    · 25+ {kes(product.prices[3])}
                  </span>
                </div>
                <div className="mt-2.5 mb-3 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-line/50 bg-paper px-2 py-0.5 font-mono text-[10px] text-stone">
                    {product.sku}
                  </span>
                  <span className="rounded-full border border-line/50 bg-paper px-2 py-0.5 text-[10px] font-medium text-ink-soft">
                    {typeLabel(product.type)}
                  </span>
                  <span className="surface-soft rounded-full px-2 py-0.5 text-[10px] text-brass-deep">
                    {materialLabel(product.material)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(product)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line/70 bg-paper py-2 text-xs font-semibold text-ink transition-colors hover:border-brass hover:bg-cream"
                  >
                    <Edit2 className="size-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSlug(product.slug)}
                    aria-label={`Delete ${product.name}`}
                    className="rounded-xl bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-100"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clean Tabbed Create / Edit Modal */}
      {draft ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={draft.targetSlug ? "Edit Award" : "Add Award"}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setDraft(null);
          }}
        >
          <div className="surface-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line/60 shadow-2xl">
            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-line/60 px-5 py-4">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {draft.targetSlug ? "Edit Award" : "Add Award"}
                </h2>
                {draft.targetSlug ? (
                  <button
                    type="button"
                    onClick={duplicateDraft}
                    className="inline-flex items-center gap-1 rounded-lg border border-line/75 bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brass"
                  >
                    <Copy className="size-3" />
                    Duplicate
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Close modal"
                className="rounded-xl p-2 text-stone transition-colors hover:bg-paper hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex shrink-0 overflow-x-auto border-b border-line/60 px-5">
              {MODAL_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "flex items-center gap-1.5 border-b-2 px-3.5 py-3 text-sm font-medium whitespace-nowrap transition-colors",
                      active
                        ? "border-brass-deep font-semibold text-brass-deep"
                        : "border-transparent text-stone hover:text-ink",
                    )}
                  >
                    <Icon className="size-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              {activeTab === "basic" ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Award Name
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => {
                          const name = e.target.value;
                          setDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  name,
                                  ...(!current.targetSlug ? { slug: slugifyName(name) } : {}),
                                }
                              : current,
                          );
                        }}
                        placeholder="e.g. Executive Satin Banner & Chrome Pole"
                        className={cn(fieldCls, "mt-1")}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        SKU
                      </label>
                      <input
                        type="text"
                        value={draft.sku}
                        onChange={(e) => updateDraft("sku", e.target.value)}
                        placeholder="e.g. FLG-101"
                        className={cn(fieldCls, "mt-1 font-mono")}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        URL Slug
                      </label>
                      <input
                        type="text"
                        value={draft.slug}
                        readOnly={Boolean(draft.targetSlug)}
                        onChange={(e) => updateDraft("slug", e.target.value)}
                        className={cn(fieldCls, "mt-1 font-mono", draft.targetSlug && "opacity-65")}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Visibility Status
                      </label>
                      <select
                        value={draft.isPublished ? "published" : "draft"}
                        onChange={(e) => updateDraft("isPublished", e.target.value === "published")}
                        className={cn(fieldCls, "mt-1")}
                      >
                        <option value="published">Published (Live in shop)</option>
                        <option value="draft">Draft (Hidden from customers)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Description (About this award)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.story}
                      onChange={(e) => updateDraft("story", e.target.value)}
                      className={cn(fieldCls, "mt-1 min-h-24 py-2.5 resize-none")}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Short Tagline
                    </label>
                    <input
                      type="text"
                      value={draft.blurb}
                      onChange={(e) => updateDraft("blurb", e.target.value)}
                      className={cn(fieldCls, "mt-1")}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Award Category (Trophies, Plaques, Flags &amp; Poles, Lapel Pins…)
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {types.map((t) => {
                        const checked = draft.type === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => updateDraft("type", t.id)}
                            className={cn(
                              "rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors",
                              checked
                                ? "border-ink bg-ink text-cream"
                                : "border-line/70 bg-paper/60 text-ink hover:border-brass",
                            )}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Ceremony Occasions
                    </label>
                    <div className="mt-1.5 flex flex-wrap gap-3">
                      {occasions.map((occ) => {
                        const checked = draft.occasions.includes(occ.id);
                        return (
                          <label
                            key={occ.id}
                            className="flex cursor-pointer items-center gap-1.5 text-sm text-ink"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...draft.occasions, occ.id]
                                  : draft.occasions.filter((x) => x !== occ.id);
                                updateDraft("occasions", next.length ? next : [occ.id]);
                              }}
                              className="rounded accent-burgundy"
                            />
                            {occ.short}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Search &amp; Filter Tags
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTag();
                          }
                        }}
                        placeholder="Add tag (e.g. boardroom, podium, flag)..."
                        className={cn(fieldCls, "flex-1")}
                      />
                      <button
                        type="button"
                        onClick={addTag}
                        className="rounded-xl border border-line/75 bg-paper px-4 text-xs font-semibold text-ink hover:border-brass"
                      >
                        Add
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {draft.tags.map((tag) => (
                        <span
                          key={tag}
                          className="surface-soft inline-flex items-center gap-1 rounded-full border border-line/65 px-2.5 py-1 text-xs font-medium text-brass-deep"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft(
                                "tags",
                                draft.tags.filter((item) => item !== tag),
                              )
                            }
                            aria-label={`Remove ${tag}`}
                            className="hover:text-ink"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}

              {activeTab === "pricing" ? (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-[200px] flex-1">
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Regular 1-Piece Price (KSh)
                      </label>
                      <input
                        type="number"
                        value={draft.prices[0]}
                        onChange={(e) => {
                          const next = [...draft.prices] as PriceDraft;
                          next[0] = e.target.value;
                          updateDraft("prices", next);
                        }}
                        className={cn(fieldCls, "mt-1 text-base font-bold")}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft("prices", autoBreakPrices(Number(draft.prices[0])))
                      }
                      className="surface-soft min-h-[42px] rounded-xl border border-brass/50 px-4 text-xs font-semibold text-brass-deep hover:bg-brass/15"
                    >
                      Auto-fill Bulk Tiers (-8% to -30%)
                    </button>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Volume Tier Unit Pricing (KSh each)
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {PRICE_BREAK_LABELS.map((label, idx) => (
                        <div key={label}>
                          <span className="text-xs font-medium text-stone">{label}</span>
                          <input
                            type="number"
                            value={draft.prices[idx]}
                            onChange={(e) => {
                              const next = [...draft.prices] as PriceDraft;
                              next[idx] = e.target.value;
                              updateDraft("prices", next);
                            }}
                            className={cn(
                              fieldCls,
                              "mt-1 px-2.5 text-sm font-semibold tabular-nums",
                            )}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-line/60 bg-paper p-4">
                    <p className="text-xs font-medium text-stone">Storefront Price Preview</p>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className="text-2xl font-bold text-brass-deep tabular-nums">
                        {kes(Number(draft.prices[0]) || 0)}
                      </span>
                      <span className="text-xs font-medium text-stone">
                        · 50+ bulk {kes(Number(draft.prices[4]) || 0)} each
                      </span>
                    </div>
                  </div>
                </>
              ) : null}

              {activeTab === "media" ? (
                <>
                  <div className="surface-soft rounded-2xl border border-brass/35 px-4 py-3 text-xs leading-relaxed text-ink-soft">
                    <strong className="text-ink">Standard Award Image Spec:</strong> Square (1080 ×
                    1080 px) or crisp portrait studio shot with clean breathing room around base
                    &amp; top crest. Uploaded photos auto-convert to WebP in Supabase Storage.
                  </div>
                  <AdminImageUploader
                    primaryUrl={draft.image}
                    galleryUrls={draft.gallery}
                    onChange={(primary, gallery) => {
                      setDraft((current) =>
                        current ? { ...current, image: primary, gallery } : current,
                      );
                    }}
                  />
                </>
              ) : null}

              {activeTab === "specs" ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Material
                      </label>
                      <select
                        value={draft.material}
                        onChange={(e) =>
                          updateDraft("material", e.target.value as Product["material"])
                        }
                        className={cn(fieldCls, "mt-1")}
                      >
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Approx. Size / Height
                      </label>
                      <input
                        type="text"
                        value={draft.cm}
                        onChange={(e) => updateDraft("cm", e.target.value)}
                        placeholder="e.g. 20 cm or 2.4m pole"
                        className={cn(fieldCls, "mt-1")}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Turnaround Lead (Days after proof)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={draft.lead}
                        onChange={(e) => updateDraft("lead", e.target.value)}
                        className={cn(fieldCls, "mt-1")}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Default Text Lines
                      </label>
                      <select
                        value={String(draft.lines)}
                        onChange={(e) => updateDraft("lines", Number(e.target.value) as 2 | 3)}
                        className={cn(fieldCls, "mt-1")}
                      >
                        <option value="2">2 lines (compact plate)</option>
                        <option value="3">3 lines (standard crest)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-2xl border border-line/60 bg-paper p-4">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={draft.ready}
                        onChange={(e) => updateDraft("ready", e.target.checked)}
                        className="rounded accent-burgundy"
                      />
                      Stocked blank in workshop (fast dispatch badge)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={draft.kenyan}
                        onChange={(e) => updateDraft("kenyan", e.target.checked)}
                        className="rounded accent-burgundy"
                      />
                      Kenyan-made or Kenyan heritage design
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={draft.best}
                        onChange={(e) => updateDraft("best", e.target.checked)}
                        className="rounded accent-burgundy"
                      />
                      Feature in Best Sellers
                    </label>
                  </div>
                </>
              ) : null}

              {activeTab === "plate" ? (
                <div className="grid gap-5 md:grid-cols-12 md:items-start">
                  <div className="rounded-2xl border border-line/60 bg-paper p-3 md:col-span-6">
                    <p className="mb-2 text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Live Plate Guide Preview
                    </p>
                    {previewProduct ? (
                      <AwardPreview
                        product={previewProduct}
                        engraving={{
                          lines: ["Wanjiku Kariuki", "Sales Excellence", "2026"],
                          font: "classic",
                          logoScale: 1,
                        }}
                        showGuide
                        className="aspect-square rounded-xl border border-line/50"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-4 md:col-span-6">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Quick Zone Presets
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {PLATE_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              updateDraft("plate", { ...draft.plate, ...preset.plate })
                            }
                            className="rounded-lg border border-line/75 bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:border-brass"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-stone uppercase">
                          Top (%)
                        </label>
                        <input
                          type="text"
                          value={draft.plate.top}
                          onChange={(e) =>
                            updateDraft("plate", { ...draft.plate, top: e.target.value })
                          }
                          className={cn(fieldCls, "mt-1 font-mono text-xs")}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-stone uppercase">
                          Left (%)
                        </label>
                        <input
                          type="text"
                          value={draft.plate.left}
                          onChange={(e) =>
                            updateDraft("plate", { ...draft.plate, left: e.target.value })
                          }
                          className={cn(fieldCls, "mt-1 font-mono text-xs")}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-stone uppercase">
                          Width (%)
                        </label>
                        <input
                          type="text"
                          value={draft.plate.width}
                          onChange={(e) =>
                            updateDraft("plate", { ...draft.plate, width: e.target.value })
                          }
                          className={cn(fieldCls, "mt-1 font-mono text-xs")}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-stone uppercase">
                          Height (%)
                        </label>
                        <input
                          type="text"
                          value={draft.plate.height ?? "22%"}
                          onChange={(e) =>
                            updateDraft("plate", { ...draft.plate, height: e.target.value })
                          }
                          className={cn(fieldCls, "mt-1 font-mono text-xs")}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-stone uppercase">
                        Preview Ink Contrast
                      </label>
                      <select
                        value={draft.plate.ink}
                        onChange={(e) =>
                          updateDraft("plate", {
                            ...draft.plate,
                            ink: e.target.value as Product["plate"]["ink"],
                          })
                        }
                        className={cn(fieldCls, "mt-1")}
                      >
                        <option value="ink">Dark ink (clear / light base)</option>
                        <option value="paper">Light frosted ink (dark wood / slate)</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : null}

              {activeTab === "seo" ? (
                <>
                  <div>
                    <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Ideal For (Ceremonies &amp; Recipients)
                    </label>
                    <input
                      type="text"
                      value={draft.ideal}
                      onChange={(e) => updateDraft("ideal", e.target.value)}
                      className={cn(fieldCls, "mt-1")}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Starter Layout Template
                      </label>
                      <select
                        value={draft.templateSlug ?? ""}
                        onChange={(e) => updateDraft("templateSlug", e.target.value || undefined)}
                        className={cn(fieldCls, "mt-1")}
                      >
                        <option value="">None (use uploaded photos)</option>
                        {publicProducts.map((item) => (
                          <option key={item.slug} value={item.slug}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                        Display Sort Order
                      </label>
                      <input
                        type="number"
                        value={draft.sortOrder}
                        onChange={(e) => updateDraft("sortOrder", e.target.value)}
                        className={cn(fieldCls, "mt-1")}
                      />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-line/60 bg-paper p-4">
                    <p className="text-[11px] font-semibold tracking-wider text-stone uppercase">
                      Storefront &amp; Google Preview
                    </p>
                    <p className="mt-1.5 truncate text-sm font-medium text-blue-700">
                      {draft.name || "Award Title"} | TouchAwards Kenya
                    </p>
                    <p className="truncate text-xs text-emerald-700">
                      awards.touchlineltd.co.ke/shop/
                      {draft.slug || slugifyName(draft.name) || "award-slug"}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-stone">
                      {draft.story || draft.blurb}
                    </p>
                  </div>
                </>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="surface-card flex shrink-0 items-center justify-between gap-3 border-t border-line/60 px-5 py-4">
              {draft.targetSlug ? (
                confirmDeleteSlug === draft.targetSlug ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-red-600">Confirm delete?</span>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDelete(draft.targetSlug!)}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSlug("")}
                      className="text-xs text-stone hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSlug(draft.targetSlug!)}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </button>
                )
              ) : (
                <span className="text-xs text-stone">Saved straight to live database</span>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="rounded-xl border border-line/75 px-4 py-2.5 text-xs font-semibold text-ink hover:bg-paper"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || !draft.name.trim() || !draft.sku.trim()}
                  onClick={() => void saveModal()}
                  className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-ink-soft disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {draft.targetSlug ? "Save Changes" : "Create Award"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Card / Table Quick Delete Confirm Dialog */}
      {confirmDeleteSlug && !draft ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="surface-card w-full max-w-sm rounded-3xl border border-line/60 p-6 shadow-2xl">
            <h3 className="font-display text-lg font-semibold text-ink">Remove award?</h3>
            <p className="mt-1.5 text-sm text-stone">
              Only awards with no customer order history can be deleted permanently.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteSlug("")}
                className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink hover:bg-paper"
              >
                Keep it
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete(confirmDeleteSlug)}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                {saving ? "Deleting…" : "Delete Award"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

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
