import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { BackLink } from "@/components/ui";
import { ARTICLES } from "@/lib/catalog";
import { canonicalUrl } from "@/lib/seo";

export const Route = createFileRoute("/inspiration/")({
  component: InspirationIndex,
  head: () => ({
    meta: [
      { title: "Trophy & Award Buying Guides | TouchAwards" },
      {
        name: "description",
        content:
          "Practical tips for choosing employee awards, writing trophy engravings, comparing materials, planning school prize-giving and ordering before an event.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/inspiration") }],
  }),
});

function InspirationIndex() {
  return (
    <div>
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-14">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-4">
            <BackLink
              to="/shop"
              label="Back to shop"
              className="border-white/25 bg-white/10 text-[#fff8eb] hover:border-[#e5bf68]"
            />
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/5 px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
            <BookOpen className="size-3.5" aria-hidden="true" />
            <span>Field notes &amp; buyer guides · {ARTICLES.length} essays</span>
          </div>
          <h1 className="mt-3 font-display text-3xl text-[#fff8eb] sm:text-5xl">
            How awards are actually chosen.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
            Practical guides to choosing silhouettes, writing clean inscriptions, comparing crystal
            against hardwood, and working backwards from an event date.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ul className="grid gap-4 md:grid-cols-2">
          {ARTICLES.map((article, idx) => (
            <li key={article.slug}>
              <Link
                to="/inspiration/$slug"
                params={{ slug: article.slug }}
                className="image-card spotlight-card flex h-full flex-col rounded-2xl border border-line bg-cream p-6 shadow-(--shadow-border)"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-brass-deep">
                  <span>0{idx + 1}</span>
                  <span>{article.minutes} min read</span>
                </div>
                <h2 className="mt-3 font-display text-2xl text-ink">{article.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{article.dek}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-medium text-ink">
                  Read guide <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
