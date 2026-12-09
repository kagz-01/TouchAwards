import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminErrorBanner, AdminPageHeader } from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { getAdminSiteContent, saveAdminSiteContent } from "@/lib/content/functions";
import { DEFAULT_SITE_CONTENT, type StorefrontContent } from "@/lib/content/defaults";

type ContentWorkspace = Awaited<ReturnType<typeof getAdminSiteContent>>;

const fieldClass =
  "min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20";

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

  function update<K extends keyof StorefrontContent>(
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
        subtitle="Edit the live announcement strip and homepage hero copy. Save a draft to review, then publish when ready."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 text-xs font-semibold hover:border-brass"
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
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
            <form
              className="grid gap-6"
              onSubmit={(event) => {
                event.preventDefault();
                void save(false);
              }}
            >
              <section className="grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-2 sm:p-5">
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

              <section className="grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-2 sm:p-5">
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

              <section className="grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-2 sm:p-5">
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

              <section className="grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5">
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
                    setDraft(DEFAULT_SITE_CONTENT);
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
                className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)"
              >
                <p className="text-xs font-medium tracking-widest text-stone uppercase">
                  Currently live
                </p>
                <p className="mt-3 border-b border-line pb-3 text-sm text-ink-soft">
                  {workspace.published.announcement.desktop}
                </p>
                <p className="mt-4 text-xs tracking-widest text-brass uppercase">
                  {workspace.published.homeHero.eyebrow}
                </p>
                <h2 className="mt-2 font-display text-3xl">{workspace.published.homeHero.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  {workspace.published.homeHero.description}
                </p>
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
                className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)"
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
