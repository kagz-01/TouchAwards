import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowUp, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import {
  listAdminCatalog,
  listAdminCatalogPacks,
  removeAdminCatalogPack,
  saveAdminCatalogPack,
} from "@/lib/catalog/functions";
import type { AdminCatalogProduct } from "@/lib/catalog/service.server";
import { lineTotal, type AwardPack } from "@/lib/catalog";
import { cn, kes } from "@/lib/utils";

type AdminPack = AwardPack & {
  sortOrder: number;
  isPublished: boolean;
};

type PackDraft = {
  targetId?: string;
  id: string;
  title: string;
  blurb: string;
  items: AwardPack["items"];
  sortOrder: string;
  isPublished: boolean;
};

function draftFrom(pack: AdminPack): PackDraft {
  return {
    targetId: pack.id,
    id: pack.id,
    title: pack.title,
    blurb: pack.blurb,
    items: pack.items.map((item) => ({ ...item })),
    sortOrder: String(pack.sortOrder),
    isPublished: pack.isPublished,
  };
}

const fieldClass =
  "min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20";

export const Route = createFileRoute("/admin/programs")({
  component: AdminProgramsPage,
  head: () => ({
    meta: [
      { title: "Award packs · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminProgramsPage() {
  const router = useRouter();
  const { products: publicProducts } = useCatalog();
  const [products, setProducts] = useState<AdminCatalogProduct[]>([]);
  const [packs, setPacks] = useState<AdminPack[]>([]);
  const [draft, setDraft] = useState<PackDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeletePack, setConfirmDeletePack] = useState<string | null>(null);
  const [error, setError] = useState("");
  const editorRef = useRef<HTMLElement>(null);

  const estimatedPackTotalKes = useMemo(() => {
    if (!draft) return 0;
    return draft.items.reduce((sum, item) => {
      const product = products.find((p) => p.slug === item.slug);
      if (!product) return sum;
      return sum + lineTotal(product, Math.max(1, item.qty), undefined, []);
    }, 0);
  }, [draft, products]);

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
      const [productRows, packRows] = await Promise.all([
        listAdminCatalog(),
        listAdminCatalogPacks(),
      ]);
      setProducts(productRows);
      setPacks(packRows);
      setDraft((current) => {
        if (!current) return packRows[0] ? draftFrom(packRows[0]) : null;
        const selected = packRows.find((pack) => pack.id === current.targetId);
        return selected ? draftFrom(selected) : current;
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Award packs could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function startNew() {
    setDraft({
      id: "",
      title: "",
      blurb: "",
      items: products[0] ? [{ slug: products[0].slug, qty: 1, note: "" }] : [],
      sortOrder: String(packs.length),
      isPublished: false,
    });
  }

  function updateDraft(patch: Partial<PackDraft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      await saveAdminCatalogPack({
        data: {
          ...(draft.targetId ? { targetId: draft.targetId } : {}),
          id: draft.id,
          title: draft.title,
          blurb: draft.blurb,
          items: draft.items,
          sortOrder: Number(draft.sortOrder),
          isPublished: draft.isPublished,
        },
      });
      toast.success(draft.targetId ? "Award pack updated." : "Award pack created.");
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The award pack could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deletePack(packId: string) {
    setSaving(true);
    try {
      await removeAdminCatalogPack({ data: { id: packId } });
      toast.success("Award pack deleted.");
      setConfirmDeletePack(null);
      setDraft(null);
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not delete pack.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Programs · reusable award sets"
        title="Award packs"
        subtitle="Curate repeatable school, sports and corporate award packs shown on the Bulk and Schools pages."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <Link
            to="/admin"
            className="inline-flex min-h-10 items-center rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold hover:border-brass"
          >
            Command Hub
          </Link>
        }
      />

      {loading ? <p className="text-sm text-stone">Loading award packs…</p> : null}
      <AdminErrorBanner error={error} />

      {!loading && !error ? (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
          <section id="pack-list" aria-label="Award pack list">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">{packs.length} packs</h2>
              <Button
                className="rounded-xl"
                onClick={() => {
                  startNew();
                  scrollToEditor();
                }}
                disabled={products.length === 0}
              >
                New pack
              </Button>
            </div>
            {packs.length ? (
              <ul className="mt-4 grid gap-2">
                {packs.map((pack) => (
                  <li key={pack.id}>
                    <button
                      type="button"
                      aria-pressed={draft?.targetId === pack.id}
                      onClick={() => {
                        setDraft(draftFrom(pack));
                        scrollToEditor();
                      }}
                      className={cn(
                        "w-full rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                        draft?.targetId === pack.id
                          ? "border-ink bg-paper-deep"
                          : "border-line bg-cream hover:border-brass",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-medium">{pack.title}</span>
                        <span className="text-xs text-stone">
                          {pack.isPublished ? "Live" : "Hidden"}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs text-ink-soft">
                        {pack.items.length} award lines · {pack.id}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-2xl border border-line bg-cream p-4 text-sm text-ink-soft">
                No award packs yet.
              </p>
            )}
            {publicProducts.length === 0 ? (
              <p className="mt-4 text-xs text-stone">
                Publish at least one product before adding a pack.
              </p>
            ) : null}
          </section>

          {draft ? (
            <section
              ref={editorRef}
              aria-label={draft.targetId ? "Edit award pack" : "Create award pack"}
              className="scroll-mt-20"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl">
                  {draft.targetId ? "Edit award pack" : "Create award pack"}
                </h2>
                <a
                  href="#pack-list"
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-line bg-cream px-3 text-xs font-medium xl:hidden"
                >
                  <ArrowUp className="size-3.5" /> List
                </a>
              </div>
              <div className="mt-4 grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-2 sm:p-5">
                <label className="grid gap-1.5 text-sm">
                  Pack name
                  <input
                    className={fieldClass}
                    value={draft.title}
                    maxLength={120}
                    onChange={(event) => updateDraft({ title: event.target.value })}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Pack ID
                  <input
                    className={fieldClass}
                    value={draft.id}
                    disabled={Boolean(draft.targetId)}
                    maxLength={80}
                    onChange={(event) => updateDraft({ id: event.target.value })}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Description
                  <textarea
                    className={`${fieldClass} min-h-20 py-2`}
                    value={draft.blurb}
                    maxLength={300}
                    onChange={(event) => updateDraft({ blurb: event.target.value })}
                  />
                </label>
                <div className="grid gap-3 sm:col-span-2">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-medium">Awards in this pack</h3>
                    <Button
                      variant="ghost"
                      disabled={products.length === 0}
                      onClick={() =>
                        updateDraft({
                          items: [...draft.items, { slug: products[0].slug, qty: 1, note: "" }],
                        })
                      }
                    >
                      Add award
                    </Button>
                  </div>
                  {draft.items.map((item, index) => (
                    <div
                      key={`${item.slug}-${index}`}
                      className="grid gap-2 rounded-md border border-line bg-paper p-3 sm:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)_auto]"
                    >
                      <label className="grid gap-1 text-xs">
                        Award
                        <select
                          className={fieldClass}
                          value={item.slug}
                          onChange={(event) => {
                            const items = draft.items.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, slug: event.target.value } : row,
                            );
                            updateDraft({ items });
                          }}
                        >
                          {products.map((product) => (
                            <option key={product.slug} value={product.slug}>
                              {product.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="grid gap-1 text-xs">
                        Quantity
                        <input
                          type="number"
                          min={1}
                          max={500}
                          className={fieldClass}
                          value={item.qty}
                          onChange={(event) => {
                            const items = draft.items.map((row, rowIndex) =>
                              rowIndex === index
                                ? { ...row, qty: Number(event.target.value) }
                                : row,
                            );
                            updateDraft({ items });
                          }}
                        />
                      </label>
                      <label className="grid gap-1 text-xs">
                        Engraving note
                        <input
                          className={fieldClass}
                          value={item.note}
                          maxLength={80}
                          onChange={(event) => {
                            const items = draft.items.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, note: event.target.value } : row,
                            );
                            updateDraft({ items });
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        aria-label={`Remove award line ${index + 1}`}
                        disabled={draft.items.length <= 1}
                        onClick={() =>
                          updateDraft({
                            items: draft.items.filter((_, rowIndex) => rowIndex !== index),
                          })
                        }
                        className="min-h-11 self-end rounded-md border border-line px-3 text-xs hover:border-brass disabled:opacity-40"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <label className="grid gap-1.5 text-sm">
                  Listing order
                  <input
                    type="number"
                    min={0}
                    className={fieldClass}
                    value={draft.sortOrder}
                    onChange={(event) => updateDraft({ sortOrder: event.target.value })}
                  />
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.isPublished}
                    onChange={(event) => updateDraft({ isPublished: event.target.checked })}
                  />
                  Published in the storefront
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <Button onClick={() => void save()} disabled={saving}>
                      {saving ? "Saving…" : draft.targetId ? "Save pack" : "Create pack"}
                    </Button>
                    {estimatedPackTotalKes > 0 ? (
                      <span className="rounded-lg border border-brass/35 bg-paper px-3 py-1.5 text-xs font-semibold tabular-nums text-ink">
                        Est. pack value: {kes(estimatedPackTotalKes)}
                      </span>
                    ) : null}
                  </div>
                  {draft.targetId ? (
                    confirmDeletePack === draft.targetId ? (
                      <div className="flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs text-red-900">
                        <span>Delete pack?</span>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void deletePack(draft.targetId!)}
                          className="rounded bg-red-700 px-2 py-0.5 font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePack(null)}
                          className="px-1 text-stone"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        className="rounded-xl text-xs text-red-700 hover:bg-red-50"
                        onClick={() => setConfirmDeletePack(draft.targetId!)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Delete pack
                      </Button>
                    )
                  ) : null}
                </div>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
