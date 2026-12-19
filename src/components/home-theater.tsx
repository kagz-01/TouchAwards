import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  MessageCircle,
  MoveHorizontal,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { waLink } from "@/lib/brand";
import { AwardPreview } from "@/components/preview";
import { DEFAULT_CRAFT_SHOWCASE, type CraftShowcaseItem } from "@/lib/content/defaults";
import { CeremonialMarquee } from "@/components/ui";
import { unitPrice, type Product } from "@/lib/catalog";
import { usePointerGlowRef } from "@/lib/motion";
import { cn, kes } from "@/lib/utils";

function GalleryTrophyTile({
  product,
  duplicate = false,
}: {
  product: Product;
  duplicate?: boolean;
}) {
  const price = unitPrice(product, 1);
  return (
    <Link
      to="/shop/$slug"
      params={{ slug: product.slug }}
      tabIndex={duplicate ? -1 : undefined}
      aria-hidden={duplicate ? true : undefined}
      className="group/tile block rounded-2xl border border-white/12 bg-white/5 p-3 backdrop-blur-sm transition-[border-color,transform,background-color] duration-300 hover:-translate-y-0.5 hover:border-[#e5bf68]/60 hover:bg-white/8"
    >
      <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-[#fbf7ef] p-2.5 shadow-inner">
        <img
          src={product.image}
          alt={duplicate ? "" : product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain transition-transform duration-500 group-hover/tile:scale-105"
        />
        {product.ready ? (
          <span className="absolute top-2 left-2 rounded-full bg-[#712125] px-2 py-0.5 font-mono text-[10px] font-medium text-[#fff8eb]">
            48h Blank
          </span>
        ) : null}
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <p className="line-clamp-1 font-display text-sm font-medium text-[#fff8eb] group-hover/tile:text-[#f2d58e]">
          {product.name}
        </p>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#f2d58e]">
          {kes(price)}
        </span>
      </div>
      <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#fff8eb]/65">
        <span className="capitalize">{product.material}</span>
        <span className="font-mono">{product.lead}d after proof</span>
      </div>
    </Link>
  );
}

export function HeroGalleryStage({
  products,
  homeHero,
}: {
  products: Product[];
  homeHero: {
    eyebrow: string;
    title: string;
    description: string;
  };
}) {
  const [paused, setPaused] = useState(false);

  const { leftColumn, rightColumn, mobileShowcase } = useMemo(() => {
    const featured = products.filter((p) => p.best || p.kenyan);
    const pool = featured.length >= 6 ? featured : products;
    const colA = pool.filter((_, idx) => idx % 2 === 0).slice(0, 6);
    const colB = pool.filter((_, idx) => idx % 2 === 1).slice(0, 6);
    const left = colA.length ? colA : pool.slice(0, 4);
    const right = colB.length ? colB : left;
    return {
      leftColumn: left,
      rightColumn: right,
      mobileShowcase: pool.slice(0, 6),
    };
  }, [products]);

  return (
    <section
      aria-labelledby="home-hero-title"
      className="hero-obsidian-stage relative isolate overflow-hidden border-b border-[#e5bf68]/20"
    >
      <div
        className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-60"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-32 right-[18%] h-80 w-80 rounded-full bg-[#c79a32]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-8 px-4 pt-6 pb-6 sm:px-6 sm:pt-10 lg:min-h-148 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-10">
        <div className="hero-enter min-w-0 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/5 px-3 py-1.5 backdrop-blur-sm">
              <span className="size-2 shrink-0 rounded-full bg-[#e5bf68]" aria-hidden="true" />
              <span className="truncate font-mono text-[11px] font-medium tracking-[0.16em] text-[#f2d58e] uppercase">
                {homeHero.eyebrow || "Nairobi Awards Atelier"}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
              <Sparkles className="size-3" aria-hidden="true" />
              48h Nairobi Express
            </span>
          </div>

          <h1
            id="home-hero-title"
            className="mt-4 max-w-[13ch] font-display text-[2.2rem] leading-[1.01] tracking-tight text-[#fff8eb] sm:text-5xl lg:text-[4.25rem]"
          >
            {homeHero.title}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#fff8eb]/82 sm:text-lg">
            {homeHero.description}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              to="/shop"
              className="brass-sheen inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#c79a32] px-6 text-sm font-semibold text-[#230c0f] shadow-[0_12px_28px_rgb(199_154_50/24%)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#d8ab43]"
            >
              Browse trophies &amp; awards
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/custom"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/6 px-5 text-sm font-medium text-[#fff8eb] backdrop-blur-md transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#e5bf68] hover:bg-white/11"
            >
              Open custom studio
            </Link>
            <Link
              to="/bulk"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-2 text-sm font-medium text-[#f2d58e] underline-offset-4 hover:underline sm:ml-1"
            >
              Plan bulk order <span aria-hidden="true">→</span>
            </Link>
          </div>

          <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-white/12 pt-5 sm:gap-5">
            <div>
              <dt className="font-mono text-[10px] tracking-[0.14em] text-[#f2d58e]/85 uppercase">
                Proof guarantee
              </dt>
              <dd className="mt-1 text-xs font-medium text-[#fff8eb] sm:text-sm">
                Approved before cut
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] tracking-[0.14em] text-[#f2d58e]/85 uppercase">
                Express blanks
              </dt>
              <dd className="mt-1 text-xs font-medium text-[#fff8eb] sm:text-sm">
                48h Nairobi dispatch
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] tracking-[0.14em] text-[#f2d58e]/85 uppercase">
                Showroom
              </dt>
              <dd className="mt-1 text-xs font-medium text-[#fff8eb] sm:text-sm">
                Park Towers, CBD
              </dd>
            </div>
          </dl>
        </div>

        {/* Mobile / tablet horizontal trophy reel so 375px stays fast & tactile */}
        <div className="min-w-0 lg:hidden">
          <div className="mb-2 flex items-center justify-between text-xs text-[#f2d58e]">
            <span className="font-mono tracking-[0.15em] uppercase">Crafted specimens</span>
            <Link to="/shop" className="font-medium underline-offset-4 hover:underline">
              All awards →
            </Link>
          </div>
          <div
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
            aria-label="Featured trophies showcase"
          >
            {mobileShowcase.map((product) => (
              <div key={product.slug} className="w-[14.25rem] shrink-0 snap-start">
                <GalleryTrophyTile product={product} />
              </div>
            ))}
          </div>
        </div>

        {/* Desktop dual opposing vertical trophy showcase */}
        <div className="relative hidden lg:col-span-6 lg:block">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#f2d58e]/85 uppercase">
              Live gallery · Hover or click any award
            </p>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/6 px-3 font-mono text-[11px] text-[#fff8eb] transition-colors hover:border-[#e5bf68]"
            >
              {paused ? (
                <>
                  <Play className="size-3" aria-hidden="true" /> Resume
                </>
              ) : (
                <>
                  <Pause className="size-3" aria-hidden="true" /> Pause
                </>
              )}
            </button>
          </div>

          <div
            className="grid h-[31rem] grid-cols-2 gap-4 overflow-hidden"
            aria-label="Featured awards rotating gallery"
          >
            <div
              className="gallery-marquee-col h-full overflow-hidden"
              data-paused={paused ? "true" : "false"}
            >
              <div className="gallery-marquee-track-down flex flex-col gap-3.5">
                {leftColumn.map((product) => (
                  <GalleryTrophyTile key={`a-${product.slug}`} product={product} />
                ))}
                {leftColumn.map((product) => (
                  <GalleryTrophyTile key={`a-dup-${product.slug}`} product={product} duplicate />
                ))}
              </div>
            </div>

            <div
              className="gallery-marquee-col h-full overflow-hidden"
              data-paused={paused ? "true" : "false"}
            >
              <div className="gallery-marquee-track-up flex flex-col gap-3.5">
                {rightColumn.map((product) => (
                  <GalleryTrophyTile key={`b-${product.slug}`} product={product} />
                ))}
                {rightColumn.map((product) => (
                  <GalleryTrophyTile key={`b-dup-${product.slug}`} product={product} duplicate />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ceremony Mood / Intent Quick-Route Bar */}
      <div className="relative z-10 border-t border-white/10 bg-black/25 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto pb-0.5 whitespace-nowrap no-scrollbar">
          <span className="shrink-0 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#f2d58e]/75 uppercase">
            Who are you honouring?
          </span>
          <Link
            to="/occasion/$slug"
            params={{ slug: "corporate" }}
            className="shrink-0 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#fff8eb] transition-colors hover:border-[#e5bf68] hover:bg-white/12"
          >
            Corporate Excellence
          </Link>
          <Link
            to="/occasion/$slug"
            params={{ slug: "sports" }}
            className="shrink-0 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#fff8eb] transition-colors hover:border-[#e5bf68] hover:bg-white/12"
          >
            Sports &amp; Tournaments
          </Link>
          <Link
            to="/occasion/$slug"
            params={{ slug: "school" }}
            className="shrink-0 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#fff8eb] transition-colors hover:border-[#e5bf68] hover:bg-white/12"
          >
            School Prize-Giving
          </Link>
          <Link
            to="/shop"
            search={{ sort: "best" }}
            className="shrink-0 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#fff8eb] transition-colors hover:border-[#e5bf68] hover:bg-white/12"
          >
            Long Service &amp; Gala
          </Link>
          <Link
            to="/custom"
            className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#e5bf68]/45 bg-[#c79a32]/20 px-3 py-1.5 text-xs font-semibold text-[#f2d58e] transition-colors hover:bg-[#c79a32]/30"
          >
            <Sparkles className="size-3" aria-hidden="true" />
            Custom Studio
          </Link>
        </div>
      </div>

      <CeremonialMarquee
        ariaLabel="TouchAwards quality guarantees and Nairobi services"
        className="border-t border-white/10 bg-[#140709]/85 text-[#f2d58e]"
        items={[
          { label: "Proof approved before engraving", detail: "ZERO SURPRISES" },
          { label: "Optical crystal, marble & brass", detail: "BESPOKE FINISH" },
          { label: "Express 48h stock blanks", detail: "NAIROBI DESK" },
          { label: "Park Towers showroom collection", detail: "CBD PICKUP" },
          { label: "M-Pesa, Visa & Mastercard", detail: "KES CHECKOUT" },
          { label: "Bulk recipient lists", detail: "SCHOOLS & TEAMS" },
        ]}
      />
    </section>
  );
}

export function InstitutionalTrustBand() {
  const pillars = [
    {
      Icon: ShieldCheck,
      title: "Proof-Before-Cut Guarantee",
      detail: "We never engrave until you approve the live digital wording proof.",
    },
    {
      Icon: Award,
      title: "Trusted Across Kenya",
      detail: "Serving corporates, universities, sports federations, NGOs & schools.",
    },
    {
      Icon: Clock,
      title: "48h Express Nairobi Blanks",
      detail: "Ready-to-brand crystal, brass & wood stock dispatched from CBD.",
    },
    {
      Icon: Truck,
      title: "Event-Date Delivery Lock",
      detail: "Scheduled Nairobi rider drop-off & upcountry courier tracking.",
    },
  ];

  return (
    <section
      aria-label="TouchAwards institutional guarantees"
      className="border-b border-line/70 bg-cream/90 px-4 py-5 sm:px-6"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {pillars.map(({ Icon, title, detail }) => (
          <div key={title} className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-brass/35 bg-paper text-brass-deep">
              <Icon className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink">{title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-soft">{detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function BeforeAfterEngraveSlider({
  products,
  craftShowcase,
}: {
  products: Product[];
  craftShowcase?: CraftShowcaseItem[];
}) {
  const specimens = useMemo(
    () => (craftShowcase && craftShowcase.length > 0 ? craftShowcase : DEFAULT_CRAFT_SHOWCASE),
    [craftShowcase],
  );

  const [specimenIdx, setSpecimenIdx] = useState(0);
  const [split, setSplit] = useState(52);
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);

  const activeSpecimen = specimens[Math.min(specimenIdx, specimens.length - 1)] ?? specimens[0];
  const linkedProduct =
    (activeSpecimen?.productSlug
      ? products.find((p) => p.slug === activeSpecimen.productSlug)
      : undefined) ?? products[0];

  if (!activeSpecimen) return null;

  function updateFromClientX(clientX: number) {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(4, Math.min(96, next)));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    updateFromClientX(event.clientX);
  }

  function onPointerUp() {
    setDragging(false);
  }

  function onSliderKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSplit((s) => Math.max(4, s - 6));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setSplit((s) => Math.min(96, s + 6));
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <p className="font-mono text-xs tracking-[0.2em] text-brass-deep uppercase">
            Show, don&apos;t tell · Live craft lens
          </p>
          <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            From blank stock to <em className="italic text-brass-deep">stage-ready proof</em>.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
            Drag the brass slider across the piece to compare an untouched blank beside a proofed,
            deep-etched finish with crisp typography and presentation sealing.
          </p>

          <div className="mt-6">
            <p className="mb-2 font-mono text-[11px] tracking-[0.16em] text-stone uppercase">
              01 · Pick a material specimen
            </p>
            <div className="flex flex-wrap gap-2">
              {specimens.map((item, idx) => {
                const active = idx === specimenIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpecimenIdx(idx)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-medium transition-colors sm:text-sm",
                      active
                        ? "border-ink bg-ink text-cream"
                        : "surface-card border-line text-ink hover:border-brass",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="surface-card mt-5 rounded-2xl border border-line/70 p-4 shadow-2xs">
            <p className="font-mono text-[10px] font-semibold tracking-widest text-stone uppercase">
              02 · Branding method applied
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brass-deep">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              {activeSpecimen.method}
            </p>
            {activeSpecimen.caption ? (
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">{activeSpecimen.caption}</p>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Link
              to="/custom"
              search={linkedProduct ? { slug: linkedProduct.slug } : {}}
              className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-medium text-cream no-underline transition-transform hover:-translate-y-0.5"
            >
              Try your name on this piece <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            {linkedProduct ? (
              <Link
                to="/shop/$slug"
                params={{ slug: linkedProduct.slug }}
                className="surface-card inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium text-ink no-underline hover:border-brass"
              >
                View award ({linkedProduct.cm})
              </Link>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="surface-card overflow-hidden rounded-3xl border border-line/70 p-3 shadow-(--shadow-border) sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
              <div className="flex items-center gap-2 font-mono text-[11px] text-stone">
                <span className="inline-block size-2 rounded-full bg-brass" aria-hidden="true" />
                <span>{activeSpecimen.method}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  ["Raw Blank", 12],
                  ["Split", 50],
                  ["Branded Finish", 88],
                ].map(([label, pos]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSplit(Number(pos))}
                    className="surface-soft rounded-full border border-line px-2.5 py-1 font-mono text-[10px] font-medium text-ink hover:border-brass"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              ref={viewportRef}
              role="slider"
              tabIndex={0}
              aria-label="Compare raw stock blank against branded award finish"
              aria-valuemin={4}
              aria-valuemax={96}
              aria-valuenow={Math.round(split)}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onSliderKeyDown}
              className="relative aspect-4/3 w-full cursor-ew-resize touch-none overflow-hidden rounded-2xl border border-line/80 bg-white select-none"
            >
              {/* Right layer: Raw Unengraved Stock Blank Photo */}
              <div className="absolute inset-0">
                <img
                  src={activeSpecimen.rawImage}
                  alt={`${activeSpecimen.label} unbranded raw blank`}
                  draggable={false}
                  className="h-full w-full object-contain p-3 sm:p-5"
                />
                <span className="absolute right-3 bottom-3 z-10 rounded-full border border-[#dfcfb7] bg-[#fffdf8]/95 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#5c4e48] uppercase shadow-xs">
                  Raw blank
                </span>
              </div>

              {/* Left clipped reveal: Real Branded / Logo Photo */}
              <div
                className="absolute inset-0 bg-white"
                style={{ clipPath: `polygon(0 0, ${split}% 0, ${split}% 100%, 0 100%)` }}
              >
                <img
                  src={activeSpecimen.brandedImage}
                  alt={`${activeSpecimen.label} branded with ${activeSpecimen.method}`}
                  draggable={false}
                  className="h-full w-full object-contain p-3 sm:p-5"
                />
                <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#e5bf68]/45 bg-[#1a0a0c]/92 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#f2d58e] uppercase shadow-sm">
                  <CheckCircle2 className="size-3.5 text-[#e5bf68]" aria-hidden="true" />
                  {activeSpecimen.method}
                </span>
              </div>

              {/* Divider handle */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 -translate-x-1/2 bg-[#e5bf68] shadow-[0_0_14px_rgb(229_191_104/70%)]"
                style={{ left: `${split}%` }}
              >
                <div className="absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#e5bf68] bg-[#1a0a0c] text-[#f2d58e] shadow-lg">
                  <MoveHorizontal className="size-4" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const PROCESS_STEPS = [
  {
    index: "01",
    title: "Select the silhouette & material",
    summary:
      "Optical crystal for light refraction, warm hardwood for permanence, or architectural metal for championship weight.",
    badge: "Silhouette locked",
    checklist: ["Dimensions & base balance verified", "Lead time shown upfront in days"],
  },
  {
    index: "02",
    title: "Position wording & crest on the plate",
    summary:
      "Line breaks, capital hierarchy, and logo sizing align to the exact printable face of that specific trophy.",
    badge: "Engraving guide active",
    checklist: ["Plate safe-zone mapped per product", "Supports 1 winner or 500-name roster"],
  },
  {
    index: "03",
    title: "Approve the proof before laser cut",
    summary:
      "We send your final digital layout proof first. Not a single letter touches crystal or brass until you say yes.",
    badge: "Zero surprises lock",
    checklist: ["Spelling & date check built-in", "Remake promise if cut differs from proof"],
  },
  {
    index: "04",
    title: "Inspect at Park Towers or dispatch",
    summary:
      "Foam-seated in rigid presentation boxes and timed to your exact ceremony date in Nairobi or upcountry.",
    badge: "Ceremony ready",
    checklist: ["Park Towers CBD pickup ready", "Protective courier across Kenya"],
  },
] as const;

export function ProcessScrollAtelier({ products }: { products: Product[] }) {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const benchProduct =
    products.find((p) => p.slug === "sail-plate") ??
    products.find((p) => p.material === "crystal") ??
    products[0];

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.stepIndex);
            if (!Number.isNaN(idx)) setActiveStep(idx);
          }
        }
      },
      { rootMargin: "-38% 0px -42% 0px", threshold: 0.15 },
    );

    for (const el of stepRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  if (!benchProduct) return null;
  const current = PROCESS_STEPS[activeStep] ?? PROCESS_STEPS[0];

  return (
    <section className="home-band home-band--surface border-y border-line/70">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="font-mono text-xs tracking-[0.2em] text-brass-deep uppercase">
            How every order moves through the workshop
          </p>
          <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            From first idea to <em className="italic text-brass-deep">stage presentation</em>.
          </h2>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Scroll through or tap any stage to watch how a piece goes from raw stock to approved
            proof.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Sticky Interactive Proof Bench */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="hero-obsidian-stage overflow-hidden rounded-3xl border border-[#e5bf68]/30 p-5 text-[#fff8eb] shadow-[0_24px_60px_rgb(20_8_10/28%)] sm:p-6">
              <div className="flex items-center justify-between border-b border-white/12 pb-3">
                <span className="font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                  Stage {current.index} / 04
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5bf68]/40 bg-white/6 px-2.5 py-0.5 font-mono text-[10px] text-[#f2d58e]">
                  <Sparkles className="size-3" aria-hidden="true" />
                  {current.badge}
                </span>
              </div>

              <div className="relative mt-4 aspect-4/3 overflow-hidden rounded-2xl border border-white/12 bg-[#fbf7ef] p-4">
                <AwardPreview
                  product={benchProduct}
                  engraving={{
                    lines:
                      activeStep >= 1
                        ? ["DR. AMINA HASSAN", "Lifetime Service Honour", "Nairobi Gala · 2026"]
                        : ["", "", ""],
                    font: "classic",
                    logoScale: 1,
                  }}
                  className="h-full w-full bg-transparent shadow-none"
                />

                {activeStep === 1 ? (
                  <div
                    className="pointer-events-none absolute border-2 border-dashed border-[#c79a32] bg-[#c79a32]/10 transition-all duration-300"
                    style={{
                      top: benchProduct.plate.top,
                      left: benchProduct.plate.left,
                      width: benchProduct.plate.width,
                      height: benchProduct.plate.height ?? "26%",
                    }}
                  />
                ) : null}

                {activeStep === 2 ? (
                  <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#1b0d0f] px-3 py-1 font-mono text-[10px] font-semibold text-[#f2d58e] shadow-md">
                    <ShieldCheck className="size-3.5 text-[#e5bf68]" aria-hidden="true" />
                    APPROVED · READY TO CUT
                  </div>
                ) : null}

                {activeStep === 3 ? (
                  <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#712125] px-3 py-1 font-mono text-[10px] font-semibold text-[#fff8eb] shadow-md">
                    <Truck className="size-3.5 text-[#e5bf68]" aria-hidden="true" />
                    BOXED FOR PARK TOWERS
                  </div>
                ) : null}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-[#fff8eb]/80">
                <span className="font-display text-base text-[#fff8eb]">{benchProduct.name}</span>
                <span className="font-mono text-[#f2d58e]">{benchProduct.cm}</span>
              </div>

              <ul className="mt-3 grid gap-1.5 border-t border-white/12 pt-3 text-xs text-[#fff8eb]/85">
                {current.checklist.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-[#e5bf68]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Timeline Cards */}
          <div className="grid gap-4 lg:col-span-7">
            {PROCESS_STEPS.map((step, idx) => {
              const isActive = idx === activeStep;
              return (
                <button
                  key={step.index}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step-index={idx}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  aria-pressed={isActive}
                  className={cn(
                    "w-full rounded-2xl border p-5 text-left transition-[border-color,background-color,box-shadow,transform] duration-200 sm:p-6",
                    isActive
                      ? "border-brass bg-cream shadow-(--shadow-border-hover)"
                      : "border-line/70 bg-paper/70 hover:border-brass/60",
                  )}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full border font-mono text-xs font-semibold transition-colors",
                        isActive
                          ? "border-ink bg-ink text-cream"
                          : "border-line bg-cream text-brass-deep",
                      )}
                    >
                      {step.index}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl text-ink sm:text-2xl">{step.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft sm:text-base">
                        {step.summary}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const SCENARIOS: {
  id: string;
  label: string;
  turnaround: string;
  pain: string;
  fix: string;
  qtyHint: string;
}[] = [
  {
    id: "gala",
    label: "Corporate Gala (Nairobi)",
    turnaround: "2–3 working days",
    pain: "A winner’s surname gets spelt wrong on brass right before guests arrive.",
    fix: "Digital proof locks spelling first. Same-city courier or Park Towers collection delivers safely.",
    qtyHint: "12–40 crystal & metal pieces",
  },
  {
    id: "school",
    label: "School Prize-Giving",
    turnaround: "3–4 working days",
    pain: "Forty students share three notebooks—sizes and plaques end up mismatched.",
    fix: "Paste your full roster once in /bulk so one unified trophy family scales cleanly.",
    qtyHint: "30–150 tiered awards & plaques",
  },
  {
    id: "upcountry",
    label: "Upcountry Tournament",
    turnaround: "3–5 working days",
    pain: "Glass awards chip inside ordinary courier parcels en route to Eldoret, Kisumu, or Mombasa.",
    fix: "Individual foam-fitted presentation boxes dispatched early with transit protection built in.",
    qtyHint: "Podium cups + participation medals",
  },
];

export function CeremonyDeadlineBand() {
  const [selectedId, setSelectedId] = useState(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];
  const cardRef = usePointerGlowRef<HTMLDivElement>();

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div
        ref={cardRef}
        className="spotlight-card rounded-3xl border border-line bg-cream p-6 shadow-(--shadow-border) sm:p-8 lg:p-10"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.2em] text-brass-deep uppercase">
              Workshop reliability
            </p>
            <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
              Clear turnaround before you order.
            </h2>
            <p className="mt-2 text-sm text-ink-soft sm:text-base">
              Pick a ceremony scenario to see typical production speed, proof checks, and packing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map((item) => {
              const active = item.id === scenario.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-medium transition-colors sm:text-sm",
                    active
                      ? "border-ink bg-ink text-cream"
                      : "border-line bg-paper text-ink hover:border-brass",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-line/80 bg-paper p-5">
            <p className="font-mono text-[11px] tracking-[0.14em] text-stone uppercase">
              Typical headache
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">{scenario.pain}</p>
          </div>
          <div className="rounded-2xl border border-brass/40 bg-paper-deep/60 p-5">
            <p className="font-mono text-[11px] tracking-[0.14em] text-brass-deep uppercase">
              TouchAwards safeguard
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">{scenario.fix}</p>
          </div>
          <div className="flex flex-col justify-between rounded-2xl bg-[#1b0d0f] p-5 text-[#fff8eb]">
            <div>
              <div className="flex items-center justify-between text-xs text-[#f2d58e]">
                <span className="font-mono uppercase">Production turnaround</span>
                <Clock className="size-4" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-2xl text-[#fff8eb]">{scenario.turnaround}</p>
              <p className="mt-1 font-mono text-xs text-[#fff8eb]/70">{scenario.qtyHint}</p>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/shop"
                search={{ ready: "1" }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f2d58e] hover:underline"
              >
                Browse express-ready awards <Award className="size-3.5" aria-hidden="true" />
              </Link>
              <a
                href={waLink(
                  `Hello TouchAwards, I have an urgent event (${scenario.label}) and need to check live rush stock & same/next-day engraving.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                Need it in 24–48h? Check Rush Stock
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
