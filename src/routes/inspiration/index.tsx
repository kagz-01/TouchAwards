import { createFileRoute, Link } from "@tanstack/react-router";
import { Eyebrow } from "@/components/ui";
import { ARTICLES } from "@/lib/catalog";

export const Route = createFileRoute("/inspiration/")({
  component: InspirationIndex,
  head: () => ({
    meta: [{ title: "Guides · Touchline Awards" }],
  }),
});

function InspirationIndex() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Eyebrow>Inspiration</Eyebrow>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">How awards are actually chosen.</h1>
      <p className="mt-4 text-ink-soft">
        Short notes for the person who has to explain the choice, the wording, and the date. No invented case studies.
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
