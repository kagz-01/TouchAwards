import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { BackLink, CeremonialRule, Eyebrow } from "@/components/ui";
import { useScrollRevealRef } from "@/lib/motion";
import { canonicalUrl } from "@/lib/seo";
import { ARTICLES, QTY_BANDS, WORDING, filterProducts, sortProducts } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { getPublicCatalog } from "@/lib/catalog/functions";

const GUIDE: Record<string, string> = {
  corporate: "choose-an-employee-award",
  school: "school-prize-giving",
  sports: "how-far-ahead",
  community: "words-to-engrave",
  personal: "long-service-by-year",
};

export const Route = createFileRoute("/occasion/$slug")({
  loader: async ({ params }) => {
    const catalog = await getPublicCatalog();
    return catalog.occasions.find((occasion) => occasion.id === params.slug) ?? null;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} awards in Nairobi | TouchAwards` },
          {
            name: "description",
            content: `${loaderData.lede} Browse matching trophies, plaques and engraved awards for this occasion in Nairobi.`,
          },
        ]
      : [
          { title: "Occasion not found | TouchAwards" },
          { name: "robots", content: "noindex,nofollow" },
        ],
    links: loaderData
      ? [{ rel: "canonical", href: canonicalUrl(`/occasion/${loaderData.id}`) }]
      : [],
  }),
  component: OccasionPage,
});

function OccasionPage() {
  const occasion = Route.useLoaderData();
  const { products } = useCatalog();
  const gridRef = useScrollRevealRef<HTMLDivElement>();
  if (!occasion) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">That occasion is not on the floor.</h1>
        <Link to="/shop" className="mt-4 inline-block underline">
          Browse the shop
        </Link>
      </div>
    );
  }

  const occasionProducts = sortProducts(filterProducts({ occasion: occasion.id }, products));
  const guide = ARTICLES.find((article) => article.slug === GUIDE[occasion.id]);
  const lines = occasion.subs.flatMap((sub) => {
    const block = WORDING[sub.id];
    if (!block) return [];
    return block.lines
      .slice(0, 1)
      .map((row) => ({ label: block.label, text: row.filter(Boolean).join(" · ") }));
  });

  return (
    <div>
      <div className="surface-bar sticky top-[var(--site-header-height,56px)] z-30 border-b border-line/65 px-4 py-2 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <BackLink to="/categories" label="Categories" className="min-h-9 shrink-0 px-3 text-xs" />
          <div className="flex items-center gap-2">
            <Link
              to="/shop"
              search={{ occasion: occasion.id }}
              className="brass-sheen inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#c79a32] px-3.5 text-xs font-semibold text-[#230c0f] no-underline hover:bg-[#d8ab43]"
            >
              Shop {occasion.short} ({occasionProducts.length})
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
      <section className="hero-obsidian-stage border-b border-[#e5bf68]/20">
        <div className="mx-auto grid max-w-6xl lg:grid-cols-2">
          <div className="flex items-center justify-center bg-black/25 p-6 sm:p-10">
            <img
              src={occasion.image}
              alt={`${occasion.title} award collection`}
              className="h-52 w-full rounded-2xl bg-[#fbf7ef] object-contain p-4 sm:h-80 lg:h-full lg:max-h-96"
            />
          </div>
          <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-[#f2d58e] uppercase">
              Shop by occasion
            </p>
            <h1 className="mt-2 font-display text-3xl text-[#fff8eb] sm:text-5xl">
              {occasion.title}
            </h1>
            <p className="mt-4 max-w-md text-[#fff8eb]/82">{occasion.lede}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                search={{ occasion: occasion.id }}
                className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c79a32] px-5 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
              >
                Shop {occasion.short} ({occasionProducts.length})
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                to="/custom"
                className="inline-flex min-h-11 items-center rounded-xl border border-white/20 bg-white/6 px-4 text-sm font-medium text-[#fff8eb] hover:border-[#e5bf68]"
              >
                Open Live Studio
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="font-display text-2xl">Which moment is it?</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {occasion.subs.map((sub) => (
            <Link
              key={sub.id}
              to="/shop"
              search={{ occasion: occasion.id, sub: sub.id }}
              className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-4 text-sm transition-colors hover:border-brass"
            >
              {sub.label}
            </Link>
          ))}
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {QTY_BANDS.map((band) => (
            <Link
              key={band.id}
              to="/shop"
              search={{ occasion: occasion.id, qty: band.id }}
              className="image-card rounded-xl border border-line bg-cream p-5"
            >
              <p className="font-display text-xl">{band.label}</p>
              <p className="mt-2 text-sm text-ink-soft">
                {band.id === "bulk"
                  ? "Price breaks from 25, and a name list instead of one-by-one typing."
                  : "Prices below use this quantity so you are not guessing from a single."}
              </p>
            </Link>
          ))}
        </div>
        {(occasion.id === "school" || occasion.id === "sports") && (
          <p className="mt-4 text-sm">
            <Link to="/schools" className="underline decoration-line underline-offset-4">
              Or start from a ready pack
            </Link>
          </p>
        )}
      </section>

      <CeremonialRule index="01" label="Matching awards" className="pt-2" />

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-2xl">
            <span className="font-mono text-brass-deep">{occasionProducts.length}</span> pieces
          </h2>
          <Link
            to="/shop"
            search={{ occasion: occasion.id }}
            className="ribbon-underline text-sm font-medium text-brass-deep"
          >
            All filters
          </Link>
        </div>
        <div
          ref={gridRef}
          data-reveal-stagger
          className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 md:grid-cols-3"
        >
          {occasionProducts.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      {lines.length > 0 ? (
        <section className="border-t border-line bg-cream">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
            <div>
              <Eyebrow>Words that fit</Eyebrow>
              <h2 className="mt-2 font-display text-3xl">Suggested engraving</h2>
              <p className="mt-3 text-sm text-ink-soft">
                A starting point, not a script. The name is still the line that has to be right.
              </p>
            </div>
            <ul className="grid gap-3">
              {lines.map((line) => (
                <li
                  key={line.text}
                  className="spotlight-card rounded-xl border border-line bg-paper px-4 py-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-xs tracking-widest text-brass-deep uppercase">
                      {line.label}
                    </p>
                    <Link
                      to="/custom"
                      className="text-xs font-medium text-ink underline underline-offset-4 hover:text-brass-deep"
                    >
                      Test on preview →
                    </Link>
                  </div>
                  <p className="mt-1 font-display text-lg">{line.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="font-display text-2xl">Before you order</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="border border-line p-5">
            <p className="font-display text-xl">What if a name is wrong?</p>
            <p className="mt-2 text-sm text-ink-soft">
              Nothing is engraved until you approve the proof. If we then miss that wording, we
              remake the piece. If you approved a typo, the piece stands.
            </p>
          </div>
          <div className="border border-line p-5">
            <p className="font-display text-xl">Will it make the date?</p>
            <p className="mt-2 text-sm text-ink-soft">
              Each product page estimates from today, your town, and the slowest material in the
              order. If the ceremony is sooner, the page says so before you pay.
            </p>
          </div>
        </div>
        {guide ? (
          <Link
            to="/inspiration/$slug"
            params={{ slug: guide.slug }}
            className="ribbon-underline mt-6 inline-flex min-h-11 items-center text-sm font-medium text-brass-deep"
          >
            Read: {guide.title}
          </Link>
        ) : null}
      </section>
    </div>
  );
}
