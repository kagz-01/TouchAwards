import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowUpRight, Layers, Plus, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminImageUploader } from "@/components/admin-image-uploader";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import {
  DEFAULT_CRAFT_SHOWCASE,
  DEFAULT_SITE_CONTENT,
  type CraftShowcaseItem,
  type StorefrontContent,
} from "@/lib/content/defaults";
import { getAdminSiteContent, saveAdminSiteContent } from "@/lib/content/functions";
import { cn } from "@/lib/utils";

type ContentWorkspace = Awaited<ReturnType<typeof getAdminSiteContent>>;

const BRANDING_METHOD_SUGGESTIONS = [
  "Deep Crystal Sandblast",
  "Laser Engraved",
  "Gold Foil Stamp",
  "Full Color UV",
  "Rotary Brass Plate",
] as const;

const fieldClass =
  "surface-soft min-h-11 w-full rounded-xl border border-line/75 px-3 text-sm text-ink outline-none transition-colors focus:border-brass focus:ring-2 focus:ring-brass/20";

export const Route = createFileRoute("/admin/content")({
  component: AdminContentPage,
  head: () => ({
    meta: [
      { title: "Storefront content · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminContentPage() {
  const router = useRouter();
  const { products } = useCatalog();
  const [workspace, setWorkspace] = useState<ContentWorkspace | null>(null);
  const [draft, setDraft] = useState<StorefrontContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const current = await getAdminSiteContent();
      setWorkspace(current);
      setDraft(current.draft);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Storefront content could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function update<K extends "announcement" | "homeHero" | "contactBar" | "seoMeta">(
    section: K,
    key: keyof StorefrontContent[K],
    value: string,
  ) {
    setDraft((current) =>
      current
        ? {
            ...current,
            [section]: { ...current[section], [key]: value },
          }
        : current,
    );
  }

  function updateSpecimen(index: number, patch: Partial<CraftShowcaseItem>) {
    setDraft((current) => {
      if (!current) return current;
      const list = [...current.craftShowcase];
      const existing = list[index];
      if (!existing) return current;
      list[index] = { ...existing, ...patch };
      return { ...current, craftShowcase: list };
    });
  }

  function addSpecimen() {
    if (!draft || draft.craftShowcase.length >= 6) return;
    const starter = products[0];
    const nextItem: CraftShowcaseItem = {
      id: `specimen-${Date.now().toString(36)}`,
      label: starter ? starter.name.split(" ").slice(0, 3).join(" ") : "Custom Specimen",
      method: "Laser Engraved",
      caption: "Deep etched crest and clean title typography ready for ceremony stage.",
      rawImage: starter?.image ?? "/products/AWD-067-01.webp",
      brandedImage: starter?.image ?? "/products/AWD-067-01.webp",
      productSlug: starter?.slug ?? "",
    };
    setDraft({ ...draft, craftShowcase: [...draft.craftShowcase, nextItem] });
  }

  function removeSpecimen(index: number) {
    if (!draft || draft.craftShowcase.length <= 1) return;
    setDraft({
      ...draft,
      craftShowcase: draft.craftShowcase.filter((_, i) => i !== index),
    });
  }

  async function save(publish: boolean) {
    if (!draft) return;
    setSaving(true);
    try {
      await saveAdminSiteContent({ data: { content: draft, publish } });
      toast.success(publish ? "Storefront content published." : "Draft saved.");
      if (publish) await router.invalidate();
      await refresh();
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Storefront content could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Storefront · content studio"
        title="Storefront content"
        subtitle="Manage landing-page Before/After photography, hero copy, workshop desk turnaround notes, and SEO defaults."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <Link
            to="/"
            className="surface-card inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line/75 px-3.5 text-xs font-semibold text-ink no-underline hover:border-brass"
          >
            View storefront
            <ArrowUpRight className="size-3.5" />
          </Link>
        }
      />

      {loading ? <p className="text-sm text-stone">Loading published content…</p> : null}
      <AdminErrorBanner error={error} />

      {!loading && !error && workspace && draft ? (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
            <form
              className="grid gap-6"
              onSubmit={(event) => {
                event.preventDefault();
                void save(false);
              }}
            >
              {/* Landing Page Before / After Two-Image Showcase */}
              <section className="surface-card grid gap-5 rounded-2xl border border-line/65 p-4 shadow-2xs sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-brass-deep uppercase">
                      <Layers className="size-3.5" aria-hidden="true" />
                      Landing Craft Lens (Before / After)
                    </div>
                    <h2 className="mt-1 font-display text-2xl text-ink">Blank vs. Branded Pairs</h2>
                    <p className="mt-1 text-xs leading-relaxed text-stone">
                      Upload matching unbranded &amp; branded photos for the landing-page slider and
                      specify the branding method used on each specimen.
                    </p>
                  </div>
                  {draft.craftShowcase.length < 6 ? (
                    <button
                      type="button"
                      onClick={addSpecimen}
                      className="surface-soft inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line/75 px-3 text-xs font-bold text-ink transition-colors hover:border-brass"
                    >
                      <Plus className="size-3.5" />
                      Add Pair
                    </button>
                  ) : null}
                </div>

                <div className="grid gap-5">
                  {draft.craftShowcase.map((item, index) => (
                    <div
                      key={item.id}
                      className="surface-soft rounded-2xl border border-line/65 p-4 shadow-2xs"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line/45 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="grid size-6 place-items-center rounded-full bg-ink font-mono text-[11px] font-bold text-cream">
                            {index + 1}
                          </span>
                          <span className="font-display text-base font-medium text-ink">
                            {item.label || "New Craft Specimen"}
                          </span>
                        </div>
                        {draft.craftShowcase.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeSpecimen(index)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="size-3.5" />
                            Remove
                          </button>
                        ) : null}
                      </div>

                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <label className="grid gap-1 text-xs font-semibold text-stone uppercase">
                          Specimen Tab Label
                          <input
                            className={fieldClass}
                            maxLength={60}
                            value={item.label}
                            onChange={(e) => updateSpecimen(index, { label: e.target.value })}
                            placeholder="e.g. Crystal · M568 Orbital"
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-semibold text-stone uppercase">
                          Linked Award (Optional)
                          <select
                            value={item.productSlug}
                            onChange={(e) => {
                              const nextSlug = e.target.value;
                              const linked = products.find((p) => p.slug === nextSlug);
                              updateSpecimen(index, {
                                productSlug: nextSlug,
                                ...(linked && !item.rawImage ? { rawImage: linked.image } : {}),
                              });
                            }}
                            className={fieldClass}
                          >
                            <option value="">None (defaults to studio)</option>
                            {products.map((p) => (
                              <option key={p.slug} value={p.slug}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="mt-3.5">
                        <label className="grid gap-1 text-xs font-semibold text-stone uppercase">
                          Branding Method Used
                          <input
                            className={fieldClass}
                            maxLength={60}
                            value={item.method}
                            onChange={(e) => updateSpecimen(index, { method: e.target.value })}
                            placeholder="e.g. Full Color UV, Deep Crystal Sandblast, Gold Foil Stamp"
                          />
                        </label>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {BRANDING_METHOD_SUGGESTIONS.map((methodOption) => (
                            <button
                              key={methodOption}
                              type="button"
                              onClick={() => updateSpecimen(index, { method: methodOption })}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                                item.method === methodOption
                                  ? "border-ink bg-ink text-cream"
                                  : "surface-card border-line/70 text-ink-soft hover:border-brass",
                              )}
                            >
                              <Sparkles className="size-2.5" aria-hidden="true" />
                              {methodOption}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="mt-3.5 grid gap-1 text-xs font-semibold text-stone uppercase">
                        Finish Note (Shown beside slider)
                        <input
                          className={fieldClass}
                          maxLength={220}
                          value={item.caption}
                          onChange={(e) => updateSpecimen(index, { caption: e.target.value })}
                          placeholder="Short description of finish, etching depth, or foil material"
                        />
                      </label>

                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div className="surface-card rounded-xl border border-line/65 p-3">
                          <p className="mb-2 text-[11px] font-bold tracking-wider text-stone uppercase">
                            1 · Raw Stock Image (Before / Unbranded)
                          </p>
                          <AdminImageUploader
                            primaryUrl={item.rawImage}
                            galleryUrls={item.rawImage ? [item.rawImage] : []}
                            folder="showcase"
                            onChange={(nextUrl) => updateSpecimen(index, { rawImage: nextUrl })}
                          />
                        </div>
                        <div className="surface-card rounded-xl border border-line/65 p-3">
                          <p className="mb-2 text-[11px] font-bold tracking-wider text-brass-deep uppercase">
                            2 · Branded Finish Image (After / Logo)
                          </p>
                          <AdminImageUploader
                            primaryUrl={item.brandedImage}
                            galleryUrls={item.brandedImage ? [item.brandedImage] : []}
                            folder="showcase"
                            onChange={(nextUrl) => updateSpecimen(index, { brandedImage: nextUrl })}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="surface-card grid gap-4 rounded-2xl border border-line/65 p-4 shadow-2xs sm:grid-cols-2 sm:p-5">
                <h2 className="font-display text-2xl sm:col-span-2">Announcement strip</h2>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Mobile wording
                  <input
                    className={fieldClass}
                    maxLength={100}
                    value={draft.announcement.mobile}
                    onChange={(event) => update("announcement", "mobile", event.target.value)}
                  />
                  <span className="text-xs text-stone">Up to 100 characters.</span>
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Desktop wording
                  <textarea
                    className={`${fieldClass} min-h-20 py-2`}
                    maxLength={240}
                    value={draft.announcement.desktop}
                    onChange={(event) => update("announcement", "desktop", event.target.value)}
                  />
                  <span className="text-xs text-stone">Up to 240 characters.</span>
                </label>
              </section>

              <section className="surface-card grid gap-4 rounded-2xl border border-line/65 p-4 shadow-2xs sm:grid-cols-2 sm:p-5">
                <h2 className="font-display text-2xl sm:col-span-2">Homepage introduction</h2>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Eyebrow
                  <input
                    className={fieldClass}
                    maxLength={100}
                    value={draft.homeHero.eyebrow}
                    onChange={(event) => update("homeHero", "eyebrow", event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Main heading
                  <input
                    className={fieldClass}
                    maxLength={100}
                    value={draft.homeHero.title}
                    onChange={(event) => update("homeHero", "title", event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Supporting text
                  <textarea
                    className={`${fieldClass} min-h-28 py-2`}
                    maxLength={400}
                    value={draft.homeHero.description}
                    onChange={(event) => update("homeHero", "description", event.target.value)}
                  />
                </label>
              </section>

              <section className="surface-card grid gap-4 rounded-2xl border border-line/65 p-4 shadow-2xs sm:grid-cols-2 sm:p-5">
                <h2 className="font-display text-2xl sm:col-span-2">
                  Workshop desk &amp; turnaround
                </h2>
                <label className="grid gap-1.5 text-sm">
                  Workshop location label
                  <input
                    className={fieldClass}
                    maxLength={100}
                    value={draft.contactBar.whatsappLabel}
                    onChange={(event) => update("contactBar", "whatsappLabel", event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Desk operating hours
                  <input
                    className={fieldClass}
                    maxLength={100}
                    value={draft.contactBar.hours}
                    onChange={(event) => update("contactBar", "hours", event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm sm:col-span-2">
                  Standard turnaround banner note
                  <input
                    className={fieldClass}
                    maxLength={180}
                    value={draft.contactBar.leadTimeNote}
                    onChange={(event) => update("contactBar", "leadTimeNote", event.target.value)}
                  />
                </label>
              </section>

              <section className="surface-card grid gap-4 rounded-2xl border border-line/65 p-4 shadow-2xs sm:p-5">
                <h2 className="font-display text-2xl">Search &amp; SEO defaults</h2>
                <label className="grid gap-1.5 text-sm">
                  Default storefront tagline
                  <input
                    className={fieldClass}
                    maxLength={140}
                    value={draft.seoMeta.siteTagline}
                    onChange={(event) => update("seoMeta", "siteTagline", event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Default meta description
                  <textarea
                    className={`${fieldClass} min-h-20 py-2`}
                    maxLength={300}
                    value={draft.seoMeta.defaultDescription}
                    onChange={(event) =>
                      update("seoMeta", "defaultDescription", event.target.value)
                    }
                  />
                </label>
              </section>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="rounded-xl" disabled={saving}>
                    {saving ? "Saving…" : "Save draft"}
                  </Button>
                  <Button
                    type="button"
                    variant="brass"
                    className="rounded-xl"
                    disabled={saving}
                    onClick={() => void save(true)}
                  >
                    {saving ? "Publishing…" : "Publish changes"}
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-xl text-xs"
                  disabled={saving}
                  onClick={() => {
                    setDraft({
                      ...DEFAULT_SITE_CONTENT,
                      craftShowcase: [...DEFAULT_CRAFT_SHOWCASE],
                    });
                    toast.info("Restored defaults in draft. Save or publish to apply.");
                  }}
                >
                  Restore defaults
                </Button>
              </div>
            </form>

            <aside className="grid content-start gap-5">
              <section
                aria-label="Published content preview"
                className="surface-card rounded-2xl border border-line/65 p-5 shadow-2xs"
              >
                <p className="text-xs font-medium tracking-widest text-stone uppercase">
                  Currently live
                </p>
                <p className="mt-3 border-b border-line pb-3 text-sm text-ink-soft">
                  {workspace.published.announcement.desktop}
                </p>
                <p className="mt-4 text-xs tracking-widest text-brass-deep uppercase">
                  {workspace.published.homeHero.eyebrow}
                </p>
                <h2 className="mt-2 font-display text-3xl">{workspace.published.homeHero.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  {workspace.published.homeHero.description}
                </p>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-xs font-semibold text-stone uppercase">
                    Live Before/After pairs ({workspace.published.craftShowcase.length})
                  </p>
                  <ul className="mt-2 space-y-2">
                    {workspace.published.craftShowcase.map((pair) => (
                      <li
                        key={pair.id}
                        className="flex items-center justify-between gap-2 text-xs text-ink-soft"
                      >
                        <span className="truncate font-medium text-ink">{pair.label}</span>
                        <span className="shrink-0 font-mono text-[10px] text-brass-deep">
                          {pair.method}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                {workspace.publishedAt ? (
                  <p className="mt-4 text-xs text-stone">
                    Published{" "}
                    {new Intl.DateTimeFormat("en-KE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(workspace.publishedAt))}
                  </p>
                ) : null}
              </section>
              <section
                aria-label="Content revision history"
                className="surface-card rounded-2xl border border-line/65 p-5 shadow-2xs"
              >
                <h2 className="font-display text-xl">Recent revisions</h2>
                {workspace.revisions.length ? (
                  <ol className="mt-3 grid gap-3">
                    {workspace.revisions.map((revision, index) => (
                      <li
                        key={`${revision.createdAt}-${index}`}
                        className="border-t border-line pt-3"
                      >
                        <p className="text-sm font-medium">
                          {revision.revisionType === "published" ? "Published" : "Draft saved"}
                        </p>
                        <p className="mt-1 text-xs text-ink-soft">
                          {revision.actorEmail} ·{" "}
                          {new Intl.DateTimeFormat("en-KE", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(new Date(revision.createdAt))}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-ink-soft">
                    No edits yet. The storefront is using the approved starting content.
                  </p>
                )}
              </section>
            </aside>
          </div>
          <p className="mt-5 text-xs text-stone">
            Draft last saved by {workspace.updatedBy || "no one yet"}
            {workspace.updatedAt
              ? ` · ${new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(workspace.updatedAt))}`
              : ""}
          </p>
        </>
      ) : null}
    </div>
  );
}
