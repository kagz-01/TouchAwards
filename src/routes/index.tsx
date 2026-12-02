import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Finder } from "@/components/finder";
import { ProductCard } from "@/components/product-card";
import { CeremonialMarquee, CeremonialRule, Eyebrow } from "@/components/ui";
import { ARTICLES, PRODUCTS } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { useSiteContent } from "@/lib/content/context";
import { BRAND, waLink, WHATSAPP_ENQUIRY_TEMPLATE } from "@/lib/brand";
import { useScrollRevealRef, useVerticalParallaxRef } from "@/lib/motion";
import { canonicalUrl } from "@/lib/seo";

const FALLBACK_HERO_PRODUCTS = PRODUCTS.slice(0, 1);
const HERO_ROTATION_MS = 5000;
const HERO_TRANSITION_MS = 1100;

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

function HeroCarousel({ products }: { products: typeof PRODUCTS }) {
  const featuredProducts = products.length ? products : FALLBACK_HERO_PRODUCTS;
  const hasProducts = products.length > 0;
  const [slide, setSlide] = useState<{ current: number; previous: number | null }>({
    current: 0,
    previous: null,
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [readyProductSlug, setReadyProductSlug] = useState<string | null>(null);
  const upcomingImageRef = useRef<HTMLImageElement>(null);
  const visualRef = useVerticalParallaxRef<HTMLElement>(20);
  const { current: currentIndex, previous: previousIndex } = slide;
  const activeProduct = featuredProducts[currentIndex % featuredProducts.length];
  const previousProduct = previousIndex === null ? null : featuredProducts[previousIndex];
  const upcomingProduct = featuredProducts[(currentIndex + 1) % featuredProducts.length];
  const markUpcomingImageReady = useCallback(
    (image: HTMLImageElement) => {
      void image
        .decode()
        .then(() => {
          if (image.isConnected) setReadyProductSlug(upcomingProduct.slug);
        })
        .catch((error: unknown) => {
          if (image.isConnected) {
            console.error(
              `[home] Failed to decode featured award image: ${upcomingProduct.image}`,
              error,
            );
          }
        });
    },
    [upcomingProduct.image, upcomingProduct.slug],
  );

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);

    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const visual = visualRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!visual || !finePointer.matches || reducedMotionPreference.matches) return;

    const onPointerMove = (event: PointerEvent) => {
      const bounds = visual.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      visual.style.setProperty("--hero-parallax-x", `${-x * 12}px`);
      visual.style.setProperty("--hero-parallax-y", `${-y * 8}px`);
    };
    const resetParallax = () => {
      visual.style.setProperty("--hero-parallax-x", "0px");
      visual.style.setProperty("--hero-parallax-y", "0px");
    };

    visual.addEventListener("pointermove", onPointerMove, { passive: true });
    visual.addEventListener("pointerleave", resetParallax);
    return () => {
      visual.removeEventListener("pointermove", onPointerMove);
      visual.removeEventListener("pointerleave", resetParallax);
      resetParallax();
    };
  }, [visualRef]);

  useEffect(() => {
    const image = upcomingImageRef.current;
    if (image?.complete && image.naturalWidth > 0) markUpcomingImageReady(image);
  }, [markUpcomingImageReady]);

  useEffect(() => {
    if (reducedMotion || featuredProducts.length < 2 || readyProductSlug !== upcomingProduct.slug) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setSlide((current) => ({
        current: (current.current + 1) % featuredProducts.length,
        previous: current.current,
      }));
    }, HERO_ROTATION_MS);

    return () => window.clearInterval(timer);
  }, [featuredProducts.length, reducedMotion, readyProductSlug, upcomingProduct.slug]);

  useEffect(() => {
    if (previousIndex === null) return;

    const timer = window.setTimeout(() => {
      setSlide((current) =>
        current.current === currentIndex && current.previous === previousIndex
          ? { ...current, previous: null }
          : current,
      );
    }, HERO_TRANSITION_MS);

    return () => window.clearTimeout(timer);
  }, [currentIndex, previousIndex]);

  return (
    <figure
      ref={visualRef}
      aria-label="Featured awards"
      aria-roledescription="carousel"
      className="hero-visual relative order-2 mx-4 mb-4 h-[clamp(11.5rem,46vw,17rem)] overflow-hidden rounded-2xl sm:mx-8 sm:mb-8 sm:h-[clamp(20rem,45vw,28rem)] lg:absolute lg:inset-x-0 lg:top-0 lg:right-0 lg:bottom-[4.5rem] lg:left-[28%] lg:z-0 lg:mx-0 lg:mb-0 lg:h-auto lg:rounded-none"
    >
      <div className="hero-media absolute inset-0">
        {previousProduct && (
          <div key={`out-${previousProduct.slug}`} className="hero-slide-exit absolute inset-0 z-0">
            <img
              src={previousProduct.image}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="hero-slide-image absolute inset-0 h-full w-full object-cover object-center lg:object-[68%_center]"
            />
          </div>
        )}
        <div
          key={activeProduct.slug}
          className={`absolute inset-0 z-10 ${
            previousProduct ? "hero-slide-enter" : "hero-slide-visible"
          }`}
        >
          <img
            src={activeProduct.image}
            alt={activeProduct.name}
            loading="eager"
            fetchPriority={currentIndex === 0 && previousIndex === null ? "high" : "auto"}
            decoding="async"
            className="hero-slide-image absolute inset-0 h-full w-full object-cover object-center lg:object-[68%_center]"
          />
        </div>
        <img
          key={`preload-${upcomingProduct.slug}`}
          ref={upcomingImageRef}
          src={upcomingProduct.image}
          alt=""
          aria-hidden="true"
          loading="eager"
          fetchPriority="low"
          decoding="async"
          onLoad={(event) => markUpcomingImageReady(event.currentTarget)}
          onError={() => {
            console.error(`[home] Failed to load featured award image: ${upcomingProduct.image}`);
          }}
          className="pointer-events-none absolute top-0 left-0 h-px w-px opacity-0"
        />
        <div
          className="absolute inset-0 z-20 bg-gradient-to-t from-ink/35 via-transparent to-transparent"
          aria-hidden="true"
        />
      </div>
      <figcaption className="hero-glass absolute right-4 bottom-4 left-4 z-20 flex flex-col gap-0 rounded-xl border border-white/30 px-3 py-1 text-cream sm:right-6 sm:bottom-6 sm:left-auto sm:w-[min(32rem,calc(100%-3rem))] sm:gap-2.5 sm:px-4 sm:py-2.5 lg:py-3">
        <div className="flex items-center justify-between gap-2 sm:items-end sm:gap-3">
          <div className="min-w-0">
            <p className="hidden items-center gap-2 text-xs tracking-[0.18em] text-cream/80 uppercase sm:flex">
              <span className="font-mono text-[#f2d58e]">
                {String((currentIndex % featuredProducts.length) + 1).padStart(2, "0")}/
                {String(featuredProducts.length).padStart(2, "0")}
              </span>
              <span>
                {hasProducts ? "Featured from our catalogue" : "Our awards catalog is being updated"}
              </span>
            </p>
            <p className="line-clamp-1 font-display text-sm leading-tight sm:mt-1 sm:line-clamp-2 sm:text-xl">
              {activeProduct.name}
            </p>
          </div>
          {hasProducts ? (
            <Link
              to="/shop/$slug"
              params={{ slug: activeProduct.slug }}
              className="brass-sheen inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-white/35 px-2.5 text-xs transition-colors hover:bg-cream hover:text-ink sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              View award <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <Link
              to="/shop"
              className="brass-sheen inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-white/35 px-2.5 text-xs transition-colors hover:bg-cream hover:text-ink sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              Browse shop <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        {featuredProducts.length > 1 ? (
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            {featuredProducts.map((item, idx) => (
              <span
                key={item.slug}
                className={
                  idx === currentIndex % featuredProducts.length
                    ? "h-1 w-6 rounded-full bg-[#f2d58e] transition-all duration-300"
                    : "h-1 w-2 rounded-full bg-white/30 transition-all duration-300"
                }
              />
            ))}
          </div>
        ) : null}
      </figcaption>
    </figure>
  );
}

function Home() {
  const { products, occasions } = useCatalog();
  const { homeHero } = useSiteContent();
  const sellers = products.filter((p) => p.best).slice(0, 4);
  const kenyan = products.filter((p) => p.kenyan).slice(0, 3);
  const finderRef = useScrollRevealRef<HTMLElement>();
  const occasionsRef = useScrollRevealRef<HTMLDivElement>();
  const showcaseRef = useScrollRevealRef<HTMLDivElement>();
  const stepsRef = useScrollRevealRef<HTMLOListElement>();
  const proofRef = useVerticalParallaxRef<HTMLDivElement>(14);
  const kenyanRef = useScrollRevealRef<HTMLDivElement>();
  const guidesRef = useScrollRevealRef<HTMLDivElement>();

  return (
    <div>
      <section
        aria-labelledby="home-hero-title"
        className="hero-stage relative isolate flex min-h-0 flex-col border-b border-line lg:min-h-[40rem]"
      >
        <div className="relative z-20 order-1 flex flex-col px-4 pt-5 pb-4 sm:px-8 sm:pt-12 sm:pb-8 lg:flex-1 lg:justify-center lg:w-[60%] lg:px-12 lg:py-16 xl:px-16">
          <div className="hero-enter w-full max-w-xl">
            <Eyebrow>{homeHero.eyebrow}</Eyebrow>
            <h1
              id="home-hero-title"
              className="mt-3 max-w-[13ch] font-display text-[2.1rem] leading-[1.02] tracking-tight sm:mt-5 sm:text-6xl lg:text-[4.5rem]"
            >
              {homeHero.title}
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-soft sm:mt-5 sm:text-lg">
              {homeHero.description}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:gap-3">
              <Link
                to="/shop"
                className="brass-sheen inline-flex min-h-12 items-center justify-center rounded-lg bg-ink px-6 text-sm font-medium text-cream shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:brightness-110 sm:justify-start"
              >
                Browse trophies &amp; awards
              </Link>
              <Link
                to="/bulk"
                className="crystal-glass inline-flex min-h-12 items-center justify-center rounded-lg border border-line px-6 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 hover:border-brass sm:justify-start"
              >
                Get a bulk quote
              </Link>
            </div>
          </div>
        </div>

        <HeroCarousel products={products} />

        <div className="relative z-20 order-3 mt-auto">
          <CeremonialMarquee
            ariaLabel="TouchAwards quality guarantees and Nairobi services"
            items={[
              { label: "Proof approved before engraving", detail: "ZERO SURPRISES" },
              { label: "Optical crystal, marble & brass", detail: "BESPOKE FINISH" },
              { label: "Express 48h stock blanks", detail: "NAIROBI DESK" },
              { label: "Park Towers showroom collection", detail: "CBD PICKUP" },
              { label: "M-Pesa, Visa & Mastercard", detail: "KES CHECKOUT" },
              { label: "Bulk recipient lists", detail: "SCHOOLS & TEAMS" },
            ]}
          />
        </div>
      </section>

      <section ref={finderRef} data-reveal className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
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

      <CeremonialRule index="01" label="By occasion" />

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Eyebrow>Start with the moment</Eyebrow>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Who are you celebrating?</h2>
        <p className="mt-2 max-w-xl text-ink-soft">
          From a teammate’s milestone to school prize-giving, choose an occasion and see awards that
          suit it.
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
                  ? "image-card relative col-span-2 min-h-52 overflow-hidden rounded-2xl bg-ink shadow-[var(--shadow-border)] sm:min-h-64 lg:col-span-2 lg:row-span-2 lg:min-h-full"
                  : "image-card relative min-h-40 overflow-hidden rounded-2xl bg-ink shadow-[var(--shadow-border)] sm:min-h-52"
              }
            >
              <img
                src={occasion.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="image-card__image absolute inset-0 h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-black/45" />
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

      <CeremonialRule index="02" label="Collection" />

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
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
        <div
          ref={showcaseRef}
          data-reveal-stagger
          className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 md:grid-cols-3 lg:grid-cols-4"
        >
          {sellers.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section className="home-band home-band--surface bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-12">
          <div className="mb-4 max-w-2xl sm:mb-7">
            <Eyebrow>A clear process, from the start</Eyebrow>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl">
              <span className="sm:hidden">Your award, step by step.</span>
              <span className="hidden sm:inline">From first idea to finished award.</span>
            </h2>
            <p className="mt-2 hidden text-sm leading-relaxed text-ink-soft sm:block">
              Check the proof and timing with us before engraving starts.
            </p>
          </div>
          <ol
            ref={stepsRef}
            data-reveal-stagger
            className="grid gap-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
          >
            {[
              [
                "01",
                "Choose an award",
                "For school prize-giving, sports day, staff awards or family celebrations.",
              ],
              [
                "02",
                "Add names and wording",
                "Add names, engraving wording and your organisation’s logo.",
              ],
              [
                "03",
                "Check your proof",
                "Check spelling on your proof. We engrave after you approve.",
              ],
              [
                "04",
                "Confirm delivery",
                "Share your event date and town. We’ll confirm delivery or collection from Park Towers, Nairobi.",
              ],
            ].map(([n, title, copy]) => (
              <li
                key={n}
                className="home-step-card flex items-start gap-3 border-b border-line/70 px-1 py-2 last:border-b-0 sm:block sm:rounded-xl sm:border sm:bg-cream sm:px-5 sm:py-6 sm:shadow-[var(--shadow-border)] sm:transition-[border-color,transform,box-shadow] sm:duration-200 sm:hover:-translate-y-0.5 sm:hover:border-brass sm:last:border-b"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-brass/30 bg-paper font-mono text-[11px] font-medium tracking-wide text-brass sm:hidden"
                >
                  {n}
                </span>
                <div className="min-w-0">
                  <p
                    aria-hidden="true"
                    className="hidden font-mono text-xs tracking-widest text-brass sm:block"
                  >
                    {n}
                  </p>
                  <h3 className="font-display text-lg leading-tight sm:mt-2 sm:text-2xl">
                    {title}
                  </h3>
                  <p className="mt-1 text-[15px] leading-5 text-ink-soft sm:mt-2 sm:text-sm sm:leading-relaxed">
                    {copy}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="home-band home-band--warm">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div ref={proofRef} className="parallax-plate relative overflow-hidden rounded-2xl border border-line/60 bg-paper-deep shadow-[var(--shadow-border)]">
            <img
              src="/products/AWD-064-01.webp"
              alt="Engraved metal sail award with a name, year, and a short citation"
              loading="lazy"
              decoding="async"
              className="w-full object-contain"
            />
            <span className="crystal-glass absolute bottom-3 left-3 rounded-full border px-3 py-1 font-mono text-[11px] font-medium text-ink">
              PROOF APPROVED BEFORE CUT
            </span>
          </div>
          <div>
            <Eyebrow>Check every detail</Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">
              Your proof, <em className="italic text-brass-deep">checked together</em>.
            </h2>
            <p className="mt-3 text-ink-soft">
              The on-page preview helps you explore ideas. Before engraving, we send a proof for you
              to check—especially names, dates and wording. Production starts only after you approve
              the proof.
            </p>
            <Link
              to="/custom"
              className="brass-sheen mt-5 inline-flex min-h-11 items-center rounded-lg border border-ink px-5 text-sm font-medium transition-colors hover:bg-ink hover:text-cream"
            >
              Personalise an award
            </Link>
          </div>
        </div>
      </section>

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
              Lead times vary by award and destination. Share your event date and we’ll confirm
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
              match what you approved, we’ll remake it.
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
                className="image-card rounded-2xl border border-line/70 bg-cream p-5 shadow-[var(--shadow-border)]"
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
              Share the date and what you’re celebrating. We’ll help you check timing and choose
              what to do next.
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
