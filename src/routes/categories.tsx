import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Layers, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { CeremonialRule, Eyebrow, BackLink } from "@/components/ui";
import { filterProducts, unitPrice, type MaterialId, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { usePointerGlowRef, useScrollRevealRef } from "@/lib/motion";
import { canonicalUrl } from "@/lib/seo";
import { cn, kes } from "@/lib/utils";

export const Route = createFileRoute("/categories")({
  component: CategoriesPage,
  head: () => ({
    meta: [
      { title: "Browse Trophies by Occasion, Type & Material | TouchAwards" },
      {
        name: "description",
        content:
          "Browse trophies, plaques and awards by occasion, type or material. Compare options for schools, teams, businesses and personal milestones in Nairobi.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/categories") }],
  }),
});

const MATERIAL_NOTES: Record<
  MaterialId,
  {
    feel: string;
    marking: string;
    bestFor: string;
  }
> = {
  crystal: {
    feel: "High optical clarity & heavy stage weight",
    marking: "Frosted sandblast or sub-surface laser + colour fill",
    bestFor: "Executive galas, board honours & milestone farewells",
  },
  glass: {
    feel: "Crisp jade tint on bevelled edges",
    marking: "Precision sandblast frost for high legibility",
    bestFor: "Department awards, partner recognition & teams",
  },
  acrylic: {
    feel: "Lightweight, shatter-safe & vivid edge refraction",
    marking: "Full-colour UV print & laser contour",
    bestFor: "Modern startup honours, colourful crests & bulk runs",
  },
  wood: {
    feel: "Warm architectural hardwood with grain character",
    marking: "Satin laser burn or engraved brushed-brass plate",
    bestFor: "Long service, school heritage shields & Kenyan gifts",
  },
  metal: {
    feel: "Championship sheen in gold, silver, or bronze",
    marking: "Rotary diamond etch or sublimation colour crest",
    bestFor: "Tournaments, perpetual cups & podium series",
  },
  marble: {
    feel: "Grounded stone plinth with natural veining",
    marking: "Brushed brass nameplate fixed cleanly to base",
    bestFor: "Diplomatic tokens, architectural honours & executives",
  },
  mixed: {
    feel: "Layered timber, metal, and clear facets",
    marking: "Multi-surface engraving with custom plate",
    bestFor: "Custom signature trophies & annual category winners",
  },
};

function MaterialWorkbench({
  materials,
  products,
}: {
  materials: { id: MaterialId; label: string }[];
  products: Product[];
}) {
  const stockedMaterials = useMemo(
    () =>
      materials
        .map((m) => ({
          ...m,
          items: filterProducts({ material: m.id }, products),
        }))
        .filter((m) => m.items.length > 0),
    [materials, products],
  );

  const [selectedId, setSelectedId] = useState<MaterialId>(stockedMaterials[0]?.id ?? "crystal");
  const benchCardRef = usePointerGlowRef<HTMLDivElement>();

  const activeMaterial = stockedMaterials.find((m) => m.id === selectedId) ?? stockedMaterials[0];
  if (!activeMaterial) return null;

  const flagship = activeMaterial.items.find((p) => p.best) ?? activeMaterial.items[0];
  const note = MATERIAL_NOTES[activeMaterial.id];
  const lowestPrice = Math.min(...activeMaterial.items.map((p) => unitPrice(p, 1)));

  return (
    <div
      ref={benchCardRef}
      className="spotlight-card mt-6 overflow-hidden rounded-3xl border border-[#e5bf68]/25 bg-[#1b0d0f] text-[#fff8eb] shadow-[0_24px_54px_rgb(20_8_10/24%)]"
    >
      <div className="border-b border-white/12 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
            <Layers className="size-3.5" aria-hidden="true" />
            <span>Tap a material to inspect surface feel &amp; marking</span>
          </div>
          <span className="font-mono text-xs text-[#fff8eb]/70">
            {activeMaterial.items.length} matching{" "}
            {activeMaterial.items.length === 1 ? "piece" : "pieces"}
          </span>
        </div>

        <div role="tablist" aria-label="Award materials" className="mt-3 flex flex-wrap gap-2">
          {stockedMaterials.map((material) => {
            const active = material.id === activeMaterial.id;
            return (
              <button
                key={material.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(material.id)}
                className={cn(
                  "inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "border-[#e5bf68] bg-[#c79a32] text-[#220a0d]"
                    : "border-white/20 bg-white/6 text-[#fff8eb] hover:border-[#e5bf68]/70",
                )}
              >
                <span>{material.label}</span>
                <span
                  className={cn(
                    "font-mono text-[11px] tabular-nums",
                    active ? "text-[#220a0d]/80" : "text-[#f2d58e]",
                  )}
                >
                  {material.items.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#fbf7ef] p-5">
            <img
              src={flagship.image}
              alt={flagship.name}
              loading="lazy"
              decoding="async"
              className="mx-auto aspect-4/3 w-full object-contain"
            />
            <span className="absolute top-3 left-3 rounded-full bg-[#712125] px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider text-[#fff8eb] uppercase">
              {activeMaterial.label} flagship
            </span>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-2xl text-[#fff8eb] sm:text-3xl">
              {activeMaterial.label} Awards
            </h3>
            <p className="font-mono text-xs text-[#f2d58e] tabular-nums">From {kes(lowestPrice)}</p>
          </div>

          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/12 bg-white/4 p-3">
              <dt className="font-mono text-[10px] tracking-[0.14em] text-[#f2d58e] uppercase">
                Tactile feel
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#fff8eb]/85">{note.feel}</dd>
            </div>
            <div className="rounded-xl border border-white/12 bg-white/4 p-3">
              <dt className="font-mono text-[10px] tracking-[0.14em] text-[#f2d58e] uppercase">
                Marking finish
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#fff8eb]/85">{note.marking}</dd>
            </div>
            <div className="rounded-xl border border-white/12 bg-white/4 p-3">
              <dt className="font-mono text-[10px] tracking-[0.14em] text-[#f2d58e] uppercase">
                Ideal moment
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#fff8eb]/85">{note.bestFor}</dd>
            </div>
          </dl>

          <div className="mt-4">
            <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-[#fff8eb]/65 uppercase">
              Ready specimens in {activeMaterial.label.toLowerCase()}
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {activeMaterial.items.slice(0, 3).map((item) => (
                <Link
                  key={item.slug}
                  to="/shop/$slug"
                  params={{ slug: item.slug }}
                  className="group/spec flex items-center gap-2 rounded-xl border border-white/12 bg-white/4 p-2 transition-colors hover:border-[#e5bf68]"
                >
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-10 shrink-0 rounded-lg bg-[#fbf7ef] object-contain p-1"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#fff8eb] group-hover/spec:text-[#f2d58e]">
                      {item.name}
                    </p>
                    <p className="font-mono text-[10px] tabular-nums text-[#fff8eb]/65">
                      {kes(unitPrice(item, 1))}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              search={{ material: activeMaterial.id }}
              className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c79a32] px-5 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
            >
              Shop all {activeMaterial.label.toLowerCase()} ({activeMaterial.items.length})
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/shop/$slug"
              params={{ slug: flagship.slug }}
              className="inline-flex min-h-11 items-center rounded-xl border border-white/25 px-4 text-sm font-medium text-[#fff8eb] hover:border-[#e5bf68]"
            >
              Inspect {flagship.name.split(" ").slice(0, 2).join(" ")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoriesPage() {
  const { products, occasions, types, materials } = useCatalog();
  const occasionGridRef = useScrollRevealRef<HTMLDivElement>();
  const typeGridRef = useScrollRevealRef<HTMLDivElement>();
  const materialGridRef = useScrollRevealRef<HTMLDivElement>();

  const typeImages: Record<string, string> = {
    crystal:
      products.find((product) => product.type === "crystal")?.image ?? "/products/AWD-143.webp",
    plaque:
      products.find((product) => product.type === "plaque")?.image ?? "/products/AWD-231.webp",
    trophy:
      products.find((product) => product.type === "trophy")?.image ?? "/products/AWD-067-01.webp",
    desk: products.find((product) => product.type === "desk")?.image ?? "/products/AWD-208.webp",
    medals:
      products.find((product) => product.type === "medals")?.image ?? "/products/AWD-064.webp",
    lapels:
      products.find((product) => product.type === "lapels")?.image ?? "/products/AWD-148.webp",
    flags: products.find((product) => product.type === "flags")?.image ?? "/products/AWD-029.webp",
    corporate:
      products.find((product) => product.type === "corporate")?.image ?? "/products/AWD-279.webp",
  };

  const materialImages: Record<string, string> = {
    crystal:
      products.find((product) => product.material === "crystal")?.image ?? "/products/AWD-143.webp",
    glass:
      products.find((product) => product.material === "glass")?.image ?? "/products/AWD-104.webp",
    acrylic:
      products.find((product) => product.material === "acrylic")?.image ??
      "/products/AWD-187-02.webp",
    wood:
      products.find((product) => product.material === "wood")?.image ?? "/products/AWD-231.webp",
    metal:
      products.find((product) => product.material === "metal")?.image ?? "/products/AWD-064.webp",
    marble:
      products.find((product) => product.material === "marble")?.image ?? "/products/AWD-279.webp",
    mixed:
      products.find((product) => product.material === "mixed")?.image ??
      "/products/AWD-067-01.webp",
  };

  const stockedMaterialsCount = materials.filter(
    (m) => filterProducts({ material: m.id }, products).length > 0,
  ).length;

  return (
    <div>
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-16">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-50"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-[#f2d58e] uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>
              {products.length} curated awards · {occasions.length} occasions ·{" "}
              {stockedMaterialsCount} materials
            </span>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-3xl leading-[1.03] text-[#fff8eb] sm:text-5xl lg:text-6xl">
            Start with the moment, silhouette, or surface feel.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
            Every ceremony carries a different weight—compare glass refraction, architectural
            walnut, or tournament metal before drilling down by budget and quantity.
          </p>
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Category sections">
            {[
              ["occasion", "01 · Occasions"],
              ["material-lab", "02 · Material Lab"],
              ["award-type", "03 · Silhouettes"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-white/25 bg-white/6 px-4 font-mono text-xs font-medium text-[#fff8eb] backdrop-blur-sm transition-colors hover:border-[#e5bf68] hover:text-[#f2d58e]"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="surface-bar sticky top-[var(--site-header-height,56px)] z-30 border-b border-line/65 px-4 py-2 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <BackLink to="/shop" label="Shop" className="min-h-9 shrink-0 px-3 text-xs" />
          <nav
            aria-label="Category quick jumps"
            className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto"
          >
            {[
              ["occasion", "Occasions"],
              ["material-lab", "Material Lab"],
              ["award-type", "Silhouettes"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="surface-card inline-flex min-h-8 shrink-0 items-center rounded-full border border-line/75 px-3 text-xs font-medium text-ink transition-colors hover:border-brass"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <section id="occasion" className="scroll-mt-28 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>01 · Choose by occasion</Eyebrow>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl">What are you celebrating?</h2>
          </div>
          <Link
            to="/shop"
            className="ribbon-underline hidden min-h-11 items-center text-sm font-medium text-brass-deep sm:inline-flex"
          >
            View all awards
          </Link>
        </div>
        <div
          ref={occasionGridRef}
          data-reveal-stagger
          className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:grid-cols-3"
        >
          {occasions.map((occasion) => (
            <Link
              key={occasion.id}
              to="/occasion/$slug"
              params={{ slug: occasion.id }}
              className="image-card spotlight-card relative min-h-56 overflow-hidden rounded-2xl border border-line/70 bg-ink shadow-(--shadow-border) sm:min-h-80"
            >
              <img
                src={occasion.image}
                alt={`${occasion.title} award collection`}
                loading="lazy"
                decoding="async"
                className="image-card__image absolute inset-0 h-full w-full object-contain p-2.5 sm:p-5"
              />
              <div className="absolute inset-x-2 bottom-2 rounded-lg border border-white/20 bg-[#2b1014]/92 p-2.5 text-[#fff8eb] backdrop-blur-sm sm:inset-x-3 sm:bottom-3 sm:rounded-xl sm:p-4">
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base leading-tight text-[#fff8eb] sm:text-2xl">
                      <span className="sm:hidden">{occasion.short}</span>
                      <span className="hidden sm:inline">{occasion.title}</span>
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-snug text-[#fff8eb]/85 sm:text-sm">
                      {occasion.lede}
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/30 text-[#fff8eb] sm:size-10">
                    <ArrowRight className="size-3.5 sm:size-4" />
                  </span>
                </div>
                <span className="mt-2 block font-mono text-xs font-medium text-[#f2d58e] sm:mt-3">
                  {filterProducts({ occasion: occasion.id }, products).length} pieces
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <CeremonialRule index="02" label="Interactive Material Lab" className="py-2" />

      <section
        id="material-lab"
        className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="max-w-2xl">
          <Eyebrow>Show, don&apos;t tell · Surface comparison</Eyebrow>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl">
            Compare finishes before you shortlist.
          </h2>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Optical crystal catches ballroom light; natural hardwood brings archival warmth;
            championship metal carries podium authority.
          </p>
        </div>

        <MaterialWorkbench materials={materials} products={products} />

        <div
          ref={materialGridRef}
          data-reveal-stagger
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        >
          {materials
            .filter((material) => filterProducts({ material: material.id }, products).length > 0)
            .map((material) => (
              <Link
                key={material.id}
                to="/shop"
                search={{ material: material.id }}
                className="image-card spotlight-card overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-(--shadow-border)"
              >
                <div className="m-2 aspect-square overflow-hidden rounded-xl bg-paper-deep">
                  <img
                    src={materialImages[material.id]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="image-card__image h-full w-full object-contain p-3"
                  />
                </div>
                <div className="flex items-center justify-between px-3 pb-3 pt-1 sm:px-4">
                  <div>
                    <span className="block font-display text-base sm:text-xl">
                      {material.label}
                    </span>
                    <span className="mt-1 block font-mono text-xs text-ink-soft">
                      {filterProducts({ material: material.id }, products).length} pieces
                    </span>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-brass-deep" />
                </div>
              </Link>
            ))}
        </div>
      </section>

      <CeremonialRule index="03" label="Shapes & silhouettes" className="pt-4 pb-2" />

      <section id="award-type" className="scroll-mt-24 border-t border-line bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <Eyebrow>Choose the form</Eyebrow>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl">Shop by award silhouette</h2>
          <div
            ref={typeGridRef}
            data-reveal-stagger
            className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4"
          >
            {types.map((type) => {
              const matching = filterProducts({ type: type.id }, products);
              const startingFrom = matching.length
                ? Math.min(...matching.map((p) => unitPrice(p, 1)))
                : null;
              return (
                <Link
                  key={type.id}
                  to="/shop"
                  search={{ type: type.id }}
                  className="image-card spotlight-card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-(--shadow-border) sm:grid sm:min-h-52 sm:grid-cols-[42%_58%]"
                >
                  <div className="m-2 aspect-4/3 overflow-hidden rounded-xl bg-paper-deep sm:aspect-auto">
                    <img
                      src={typeImages[type.id]}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="image-card__image h-full w-full object-contain p-3"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center px-3 pb-3 pt-1 sm:px-4 sm:py-5">
                    <p className="font-mono text-[11px] font-medium tracking-widest text-brass-deep uppercase">
                      Award silhouette
                    </p>
                    <h3 className="mt-1 font-display text-base leading-tight sm:mt-2 sm:text-2xl">
                      {type.label}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-ink-soft sm:mt-2">
                      {matching.length} pieces
                      {startingFrom != null ? ` · From ${kes(startingFrom)}` : ""}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brass-deep sm:mt-4 sm:gap-2 sm:text-sm">
                      Browse silhouette <ArrowRight className="size-3.5 sm:size-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
