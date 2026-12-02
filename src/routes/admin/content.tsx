import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import {
  getAdminSiteContent,
  saveAdminSiteContent,
} from "@/lib/content/functions";
import type { StorefrontContent } from "@/lib/content/defaults";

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
      setError(reason instanceof Error ? reason.message : "Storefront content could not be loaded.");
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
      toast.error(reason instanceof Error ? reason.message : "Storefront content could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Storefront · content studio</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Storefront content</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Edit the live announcement and homepage introduction. Save a draft to review it here,
            then publish only when the wording is ready.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
            Refresh
          </Button>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium hover:border-brass"
          >
            View storefront
          </Link>
        </div>
      </div>

      {loading ? <p className="mt-6 text-sm text-stone">Loading published content…</p> : null}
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

      {!loading && !error && workspace && draft ? (
        <>
          <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
            <form
              className="grid gap-6"
              onSubmit={(event) => {
                event.preventDefault();
                void save(false);
              }}
            >
              <section className="grid gap-4 rounded-lg border border-line bg-cream p-4 sm:grid-cols-2 sm:p-5">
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

              <section className="grid gap-4 rounded-lg border border-line bg-cream p-4 sm:grid-cols-2 sm:p-5">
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

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save draft"}
                </Button>
                <Button
                  type="button"
                  variant="brass"
                  disabled={saving}
                  onClick={() => void save(true)}
                >
                  {saving ? "Publishing…" : "Publish changes"}
                </Button>
              </div>
            </form>

            <aside className="grid content-start gap-5">
              <section aria-label="Published content preview" className="rounded-lg border border-line bg-paper p-5">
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
                    {new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(
                      new Date(workspace.publishedAt),
                    )}
                  </p>
                ) : null}
              </section>
              <section aria-label="Content revision history" className="rounded-lg border border-line bg-cream p-5">
                <h2 className="font-display text-xl">Recent revisions</h2>
                {workspace.revisions.length ? (
                  <ol className="mt-3 grid gap-3">
                    {workspace.revisions.map((revision, index) => (
                      <li key={`${revision.createdAt}-${index}`} className="border-t border-line pt-3">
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
