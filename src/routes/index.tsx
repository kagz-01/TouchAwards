import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Finder } from "@/components/finder";
import {
  BeforeAfterEngraveSlider,
  CeremonyDeadlineBand,
  HeroGalleryStage,
  InstitutionalTrustBand,
  ProcessScrollAtelier,
} from "@/components/home-theater";
import { ProductCard } from "@/components/product-card";
import { CeremonialRule, Eyebrow } from "@/components/ui";
import { BRAND, waLink, WHATSAPP_ENQUIRY_TEMPLATE } from "@/lib/brand";
import { ARTICLES } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { useSiteContent } from "@/lib/content/context";
import { useScrollRevealRef } from "@/lib/motion";
import { canonicalUrl } from "@/lib/seo";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: [
      { title: "Trophies & Custom Awards in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Shop trophies, plaques and engraved awards in Nairobi. Personalise each piece, approve a proof before engraving, and arrange delivery around your event date.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/") }],
  }),
});

function Home() {
  const { products, occasions } = useCatalog();
  const { homeHero, craftShowcase } = useSiteContent();
  const [collectionTab, setCollectionTab] = useState<
    "best" | "crystal" | "metal" | "wood" | "medals" | "ready"
  >("best");

  const showcasedProducts = useMemo(() => {
    if (collectionTab === "best") {
      const best = products.filter((p) => p.best);
      return (best.length ? best : products).slice(0, 8);
    }
    if (collectionTab === "ready") {
      return products.filter((p) => p.ready).slice(0, 8);
    }
    if (collectionTab === "medals") {
      return products.filter((p) => p.type === "medals").slice(0, 8);
    }
    return products.filter((p) => p.material === collectionTab).slice(0, 8);
  }, [products, collectionTab]);

  const kenyan = products.filter((p) => p.kenyan).slice(0, 3);
  const finderRef = useScrollRevealRef<HTMLElement>();
  const occasionsRef = useScrollRevealRef<HTMLDivElement>();
  const showcaseRef = useScrollRevealRef<HTMLDivElement>();
  const kenyanRef = useScrollRevealRef<HTMLDivElement>();
  const guidesRef = useScrollRevealRef<HTMLDivElement>();

  return (
    <div>
      <HeroGalleryStage products={products} homeHero={homeHero} />

      <InstitutionalTrustBand />

      <section
        ref={finderRef}
        data-reveal
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <Eyebrow>A good place to start</Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">
              Find an award that <em className="italic text-brass-deep">fits</em>.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              Choose the occasion, quantity and budget. You can refine your options in the shop.
            </p>
          </div>
        </div>
        <Finder />
      </section>

      <CeremonialRule index="01" label="Craft & engraving" />

      <BeforeAfterEngraveSlider products={products} craftShowcase={craftShowcase} />

      <ProcessScrollAtelier products={products} />

      <CeremonialRule index="02" label="By occasion & collection" />

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Eyebrow>Start with the moment</Eyebrow>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Who are you celebrating?</h2>
        <p className="mt-2 max-w-xl text-ink-soft">
          From a teammate&apos;s milestone to school prize-giving, choose an occasion and see awards
          that suit it.
        </p>
        <div
          ref={occasionsRef}
          data-reveal-stagger
          className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3 lg:grid-cols-6"
        >
          {occasions.map((occasion, index) => (
            <Link
              key={occasion.id}
              to="/occasion/$slug"
              params={{ slug: occasion.id }}
              className={
                index === 0
                  ? "image-card spotlight-card relative col-span-2 min-h-52 overflow-hidden rounded-2xl bg-ink shadow-(--shadow-border) sm:min-h-64 lg:col-span-2 lg:row-span-2 lg:min-h-full"
                  : "image-card spotlight-card relative min-h-40 overflow-hidden rounded-2xl bg-ink shadow-(--shadow-border) sm:min-h-52"
              }
            >
              <img
                src={occasion.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="image-card__image absolute inset-0 h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/35 to-black/15" />
              <div className="relative flex h-full flex-col justify-end p-3 text-cream sm:p-4">
                <h3 className="font-display text-lg sm:text-2xl">{occasion.short}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-snug text-cream/90 sm:text-sm">
                  {occasion.lede}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:pb-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Made personal with your message</Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">
              Explore the awards <em className="italic text-brass-deep">collection</em>.
            </h2>
          </div>
          <Link
            to="/shop"
            search={{ sort: "best" }}
            className="ribbon-underline text-sm font-medium text-brass-deep"
          >
            Browse all awards
          </Link>
        </div>

        <div className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto pb-1 whitespace-nowrap">
          {(
            [
              { id: "best", label: "Best Sellers" },
              { id: "crystal", label: "Optical Crystal" },
              { id: "metal", label: "Metal & Brass" },
              { id: "wood", label: "Wooden Plaques" },
              { id: "medals", label: "Medals" },
              { id: "ready", label: "48h Express" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCollectionTab(tab.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                collectionTab === tab.id
                  ? "border-ink bg-ink text-cream"
                  : "border-line bg-cream text-ink hover:border-brass"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          ref={showcaseRef}
          data-reveal-stagger
          className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 md:grid-cols-3 lg:grid-cols-4"
        >
          {showcasedProducts.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <CeremonyDeadlineBand />

      <section className="home-callout brass-sheen mx-4 rounded-2xl bg-ink text-cream sm:mx-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Eyebrow>Ordering for a group?</Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">One occasion. Many names.</h2>
            <p className="mt-2 max-w-xl text-sm text-cream/85">
              Add a list of recipients, keep the shared message consistent, and request a quote for
              your school, team or organisation.
            </p>
          </div>
          <Link
            to="/bulk"
            className="brass-sheen inline-flex min-h-11 items-center rounded-lg bg-brass px-5 text-sm font-medium text-[#351013]"
          >
            Plan a bulk order
          </Link>
        </div>
      </section>

      <section className="home-band home-band--surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Eyebrow>Designed with a sense of place</Eyebrow>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">Kenyan-inspired awards.</h2>
          <p className="mt-2 max-w-xl text-ink-soft">
            Explore pieces featuring familiar Kenyan symbols and landscapes—thoughtful gifts for
            visitors, partners and people who have made a difference here.
          </p>
          <div
            ref={kenyanRef}
            data-reveal-stagger
            className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 md:grid-cols-3"
          >
            {kenyan.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </div>
      </section>

      <CeremonialRule index="03" label="Ateliers & timing" />

      <section className="home-band home-band--warm">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <Eyebrow>Before you order</Eyebrow>
            <h2 className="mt-2 font-display text-2xl">Timing, made clear.</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Lead times vary by award and destination. Share your event date and we&apos;ll confirm
              available timing before you order.
            </p>
            <Link
              to="/help"
              className="ribbon-underline mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brass-deep"
            >
              Delivery and proofing details
            </Link>
          </div>
          <div>
            <h3 className="font-display text-2xl">Your approval matters.</h3>
            <p className="mt-2 text-sm text-ink-soft">
              Custom engraving begins after you approve the proof. If the finished piece does not
              match what you approved, we&apos;ll remake it.
            </p>
          </div>
          <div>
            <h3 className="font-display text-2xl">Come see us in Nairobi.</h3>
            <p className="mt-2 text-sm text-ink-soft">
              Visit the showroom to see and handle a piece before you choose.
              <br />
              {BRAND.address}. {BRAND.hours}.
            </p>
            <a
              href={BRAND.maps}
              className="ribbon-underline mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brass-deep"
            >
              Get directions
            </a>
          </div>
        </div>
      </section>

      <section className="home-band home-band--surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <Eyebrow>Helpful advice</Eyebrow>
              <h2 className="mt-2 font-display text-3xl">A few things to consider.</h2>
            </div>
            <Link
              to="/inspiration"
              className="ribbon-underline text-sm font-medium text-brass-deep"
            >
              All guides
            </Link>
          </div>
          <div ref={guidesRef} data-reveal-stagger className="grid gap-4 md:grid-cols-3">
            {ARTICLES.slice(0, 3).map((article) => (
              <Link
                key={article.slug}
                to="/inspiration/$slug"
                params={{ slug: article.slug }}
                className="image-card spotlight-card rounded-2xl border border-line/70 bg-cream p-5 shadow-(--shadow-border)"
              >
                <p className="font-mono text-xs text-brass-deep">{article.minutes} min read</p>
                <h3 className="mt-2 font-display text-2xl">{article.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">{article.dek}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:pb-16">
        <div className="crystal-glass flex flex-col items-start justify-between gap-4 rounded-2xl border px-6 py-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl">Have an event date in mind?</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Share the date and what you&apos;re celebrating. We&apos;ll help you check timing and
              choose what to do next.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="brass-sheen inline-flex min-h-11 items-center rounded-lg bg-ink px-5 text-sm font-medium text-cream"
            >
              Ask for a quote
            </Link>
            <a
              href={waLink(WHATSAPP_ENQUIRY_TEMPLATE)}
              className="inline-flex min-h-11 items-center rounded-lg border border-line bg-paper px-5 text-sm font-medium transition-colors hover:border-brass"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
