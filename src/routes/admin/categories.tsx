import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import type { OccasionCategory } from "@/lib/catalog";
import {
  listAdminCatalogOccasions,
  saveAdminCatalogOccasion,
} from "@/lib/catalog/functions";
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
      setError(reason instanceof Error ? reason.message : "Occasion categories could not be loaded.");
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Catalog · storefront navigation</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Occasion categories</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Edit the category copy, artwork, subcategories and display order. Category IDs stay
            fixed so existing product filters and order history remain consistent.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
            Refresh
          </Button>
          <Link
            to="/admin"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium hover:border-brass"
          >
            Command Hub
          </Link>
        </div>
      </div>

      {loading ? <p className="mt-6 text-sm text-stone">Loading categories…</p> : null}
      {error ? (
        <p role="alert" className="mt-6 border border-line bg-cream p-4 text-sm">
          {error}
          {error.toLowerCase().includes("authorized") || error.toLowerCase().includes("not allowed") ? (
            <Link to="/login" className="ml-1 underline">
              Sign in with an admin account
            </Link>
          ) : null}
        </p>
      ) : null}

      {!loading && !error ? (
        <div className="mt-7 grid min-w-0 gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
          <section aria-label="Occasion category list">
            <h2 className="font-display text-2xl">{categories.length} categories</h2>
            <ul className="mt-4 grid gap-2">
              {categories.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    aria-pressed={draft?.targetId === category.id}
                    onClick={() => setDraft(draftFrom(category))}
                    className={cn(
                      "w-full rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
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
            <section aria-label={`Edit ${draft.title} category`}>
              <h2 className="font-display text-2xl">Edit category</h2>
              <div className="mt-4 grid gap-4 rounded-lg border border-line bg-cream p-4 sm:grid-cols-2 sm:p-5">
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
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Category image path
                  <input
                    className={fieldClass}
                    value={draft.image}
                    maxLength={240}
                    onChange={(event) => updateDraft({ image: event.target.value })}
                  />
                  <span className="text-xs text-stone">Use an existing image under /products/.</span>
                </label>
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
