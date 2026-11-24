import { createFileRoute, Link } from "@tanstack/react-router";
import { Eyebrow } from "@/components/ui";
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Eyebrow>Inspiration</Eyebrow>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">How awards are actually chosen.</h1>
      <p className="mt-4 text-ink-soft">
        Read practical guides to choosing an award, writing clear engraving, comparing materials, planning a school prize-giving, and working back from an event date.
      </p>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {ARTICLES.map((article) => (
          <li key={article.slug}>
            <Link to="/inspiration/$slug" params={{ slug: article.slug }} className="block py-5">
              <p className="font-display text-2xl">{article.title}</p>
              <p className="mt-1 text-sm text-ink-soft">{article.dek}</p>
              <p className="mt-2 text-xs tracking-widest text-brass uppercase">{article.minutes} min</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
