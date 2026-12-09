import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminImageUploader } from "@/components/admin-image-uploader";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import type { OccasionCategory } from "@/lib/catalog";
import { listAdminCatalogOccasions, saveAdminCatalogOccasion } from "@/lib/catalog/functions";
import type { AdminCatalogOccasion } from "@/lib/catalog/service.server";
import { cn } from "@/lib/utils";

type CategoryDraft = {
  targetId: OccasionCategory["id"];
  id: OccasionCategory["id"];
  title: string;
  short: string;
  lede: string;
  image: string;
  subs: string;
  sortOrder: string;
  isPublished: boolean;
};

const fieldClass =
  "min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20";

function draftFrom(category: AdminCatalogOccasion): CategoryDraft {
  return {
    targetId: category.id,
    id: category.id,
    title: category.title,
    short: category.short,
    lede: category.lede,
    image: category.image,
    subs: category.subs.map((sub) => `${sub.id}|${sub.label}`).join("\n"),
    sortOrder: String(category.sortOrder),
    isPublished: category.isPublished,
  };
}

export const Route = createFileRoute("/admin/categories")({
  component: AdminCategoriesPage,
  head: () => ({
    meta: [
      { title: "Occasion categories · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminCategoriesPage() {
  const router = useRouter();
  const { occasions: publicOccasions } = useCatalog();
  const [categories, setCategories] = useState<AdminCatalogOccasion[]>([]);
  const [draft, setDraft] = useState<CategoryDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editorRef = useRef<HTMLElement>(null);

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
      const rows = await listAdminCatalogOccasions();
      setCategories(rows);
      setDraft((current) => {
        if (!current) return rows[0] ? draftFrom(rows[0]) : null;
        const selected = rows.find((category) => category.id === current.targetId);
        return selected ? draftFrom(selected) : current;
      });
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Occasion categories could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function updateDraft(patch: Partial<CategoryDraft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      await saveAdminCatalogOccasion({
        data: {
          targetId: draft.targetId,
          id: draft.id,
          title: draft.title,
          short: draft.short,
          lede: draft.lede,
          image: draft.image,
          subs: draft.subs
            .split("\n")
            .map((line) => {
              const separator = line.indexOf("|");
              return separator < 0
                ? null
                : {
                    id: line.slice(0, separator).trim(),
                    label: line.slice(separator + 1).trim(),
                  };
            })
            .filter((subcategory) => subcategory !== null),
          sortOrder: Number(draft.sortOrder),
          isPublished: draft.isPublished,
        },
      });
      toast.success("Occasion category updated.");
      await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "The occasion category could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Catalog · storefront navigation"
        title="Occasion categories"
        subtitle="Edit category copy, artwork, subcategories and display order while preserving stable category IDs."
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

      {loading ? <p className="text-sm text-stone">Loading categories…</p> : null}
      <AdminErrorBanner error={error} />

      {!loading && !error ? (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
          <section id="category-list" aria-label="Occasion category list">
            <h2 className="font-display text-2xl">{categories.length} categories</h2>
            <ul className="mt-4 grid gap-2">
              {categories.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    aria-pressed={draft?.targetId === category.id}
                    onClick={() => {
                      setDraft(draftFrom(category));
                      scrollToEditor();
                    }}
                    className={cn(
                      "w-full rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                      draft?.targetId === category.id
                        ? "border-ink bg-paper-deep"
                        : "border-line bg-cream hover:border-brass",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium">{category.title}</span>
                      <span className="text-xs text-stone">
                        {category.isPublished ? "Live" : "Hidden"}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs text-ink-soft">
                      {category.subs.length} subcategories · {category.id}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-stone">
              {publicOccasions.length} categories currently visible in the storefront.
            </p>
          </section>

          {draft ? (
            <section
              ref={editorRef}
              aria-label={`Edit ${draft.title} category`}
              className="scroll-mt-20"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl">Edit category</h2>
                <a
                  href="#category-list"
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-line bg-cream px-3 text-xs font-medium xl:hidden"
                >
                  <ArrowUp className="size-3.5" /> List
                </a>
              </div>
              <div className="mt-4 grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-2 sm:p-5">
                <label className="grid gap-1.5 text-sm">
                  Category name
                  <input
                    className={fieldClass}
                    value={draft.title}
                    maxLength={120}
                    onChange={(event) => updateDraft({ title: event.target.value })}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Short label
                  <input
                    className={fieldClass}
                    value={draft.short}
                    maxLength={40}
                    onChange={(event) => updateDraft({ short: event.target.value })}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Description
                  <textarea
                    className={`${fieldClass} min-h-24 py-2`}
                    value={draft.lede}
                    maxLength={300}
                    onChange={(event) => updateDraft({ lede: event.target.value })}
                  />
                </label>
                <div className="grid gap-2 sm:col-span-2">
                  <span className="text-sm font-medium text-ink">Category image</span>
                  <AdminImageUploader
                    primaryUrl={draft.image}
                    galleryUrls={draft.image ? [draft.image] : []}
                    folder="categories"
                    onChange={(nextPrimary) => updateDraft({ image: nextPrimary })}
                  />
                </div>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Subcategories
                  <textarea
                    className={`${fieldClass} min-h-36 py-2 font-mono text-xs`}
                    value={draft.subs}
                    onChange={(event) => updateDraft({ subs: event.target.value })}
                    aria-describedby="subcategory-format"
                  />
                  <span id="subcategory-format" className="text-xs text-stone">
                    One per line, as stable-id|Customer-facing label.
                  </span>
                </label>
                <label className="grid gap-1.5 text-sm">
                  Display order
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
                  Visible in the storefront
                </label>
                <div className="sm:col-span-2">
                  <Button onClick={() => void save()} disabled={saving}>
                    {saving ? "Saving…" : "Save category"}
                  </Button>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
