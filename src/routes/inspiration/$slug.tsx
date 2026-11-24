import { createFileRoute, Link } from "@tanstack/react-router";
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
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <BackLink to="/inspiration" label="Back to guides" className="mb-5" />
      <p className="text-xs tracking-widest text-brass uppercase">{article.minutes} minute read</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">{article.title}</h1>
      <p className="mt-4 text-lg text-ink-soft">{article.dek}</p>
      <div className="mt-8 grid gap-5">
        {article.body.map((paragraph) => (
          <p key={paragraph.slice(0, 24)} className="text-ink-soft leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
      <div className="mt-12 border-t border-line pt-8">
        <p className="text-sm text-stone">Continue</p>
        <ul className="mt-3 grid gap-2">
          {more.map((item) => (
            <li key={item.slug}>
              <Link to="/inspiration/$slug" params={{ slug: item.slug }} className="underline">
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
