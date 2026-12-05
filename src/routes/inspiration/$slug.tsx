import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BackLink } from "@/components/ui";
import { ARTICLES } from "@/lib/catalog";
import { canonicalUrl } from "@/lib/seo";

export const Route = createFileRoute("/inspiration/$slug")({
  loader: ({ params }) => ARTICLES.find((article) => article.slug === params.slug) ?? null,
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `${loaderData.title} | TouchAwards` : "Guide not found | TouchAwards",
      },
      ...(loaderData
        ? [{ name: "description", content: loaderData.seoDescription }]
        : [{ name: "robots", content: "noindex,nofollow" }]),
    ],
    links: loaderData
      ? [{ rel: "canonical", href: canonicalUrl(`/inspiration/${loaderData.slug}`) }]
      : [],
  }),
  component: ArticlePage,
});

function ArticlePage() {
  const article = Route.useLoaderData();
  if (!article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">That note is not here.</h1>
        <Link to="/inspiration" className="mt-4 inline-block underline">
          All guides
        </Link>
      </div>
    );
  }
  const more = ARTICLES.filter((item) => item.slug !== article.slug).slice(0, 3);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <BackLink to="/inspiration" label="Back to guides" className="mb-5" />
      <p className="font-mono text-xs tracking-widest text-brass-deep uppercase">
        {article.minutes} minute read
      </p>
      <h1 className="mt-2 font-display text-3xl leading-tight sm:text-5xl">{article.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">{article.dek}</p>
      <div className="mt-8 grid gap-5 rounded-2xl border border-line bg-cream p-6 shadow-[var(--shadow-border)] sm:p-8">
        {article.body.map((paragraph) => (
          <p key={paragraph.slice(0, 24)} className="text-base leading-relaxed text-ink-soft">
            {paragraph}
          </p>
        ))}
      </div>
      <div className="mt-12 border-t border-line pt-8">
        <p className="font-mono text-xs tracking-wider text-stone uppercase">Continue reading</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {more.map((item) => (
            <Link
              key={item.slug}
              to="/inspiration/$slug"
              params={{ slug: item.slug }}
              className="spotlight-card flex flex-col rounded-xl border border-line bg-cream p-4 transition-colors hover:border-brass"
            >
              <span className="font-mono text-[11px] text-brass-deep">{item.minutes} min</span>
              <span className="mt-1 font-display text-base text-ink">{item.title}</span>
              <ArrowRight className="mt-auto pt-3 size-3.5 text-stone" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}
