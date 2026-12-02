import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { CeremonialRule, Eyebrow } from "@/components/ui";
import { filterProducts } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { useScrollRevealRef } from "@/lib/motion";
import { canonicalUrl } from "@/lib/seo";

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

function CategoriesPage() {
  const { products, occasions, types, materials } = useCatalog();
  const occasionGridRef = useScrollRevealRef<HTMLDivElement>();
  const typeGridRef = useScrollRevealRef<HTMLDivElement>();
  const materialGridRef = useScrollRevealRef<HTMLDivElement>();
  const typeImages: Record<string, string> = {
    crystal: products.find((product) => product.type === "crystal")?.image ?? "/products/AWD-143.webp",
    plaque: products.find((product) => product.type === "plaque")?.image ?? "/products/AWD-231.webp",
    trophy: products.find((product) => product.type === "trophy")?.image ?? "/products/AWD-067-01.webp",
    desk: products.find((product) => product.type === "desk")?.image ?? "/products/AWD-208.webp",
  };

  const materialImages: Record<string, string> = {
    crystal: products.find((product) => product.material === "crystal")?.image ?? "/products/AWD-143.webp",
    glass: products.find((product) => product.material === "glass")?.image ?? "/products/AWD-104.webp",
    acrylic: products.find((product) => product.material === "acrylic")?.image ?? "/products/AWD-187-02.webp",
    wood: products.find((product) => product.material === "wood")?.image ?? "/products/AWD-231.webp",
    metal: products.find((product) => product.material === "metal")?.image ?? "/products/AWD-064.webp",
    marble: products.find((product) => product.material === "marble")?.image ?? "/products/AWD-279.webp",
    mixed: products.find((product) => product.material === "mixed")?.image ?? "/products/AWD-067-01.webp",
  };

  return (
    <div>
      <section className="overflow-hidden border-b border-line bg-paper-deep px-4 py-8 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <Eyebrow>Browse by purpose</Eyebrow>
          <h1 className="mt-2 max-w-3xl font-display text-3xl leading-[1.05] sm:text-5xl sm:leading-[1.02] lg:text-6xl">
            Find the right award by occasion, type or material.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
            Start with what you are celebrating, the shape you have in mind, or a material. Each
            category opens matching awards you can filter by budget and quantity.
          </p>
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Category sections">
            {[
              ["occasion", "Occasions"],
              ["award-type", "Award types"],
              ["material", "Materials"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="crystal-glass inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-transform hover:-translate-y-0.5 hover:border-brass"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section id="occasion" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Choose by occasion</Eyebrow>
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
              className="image-card relative min-h-56 overflow-hidden rounded-2xl border border-line/70 bg-ink shadow-[var(--shadow-border)] sm:min-h-[20rem]"
            >
              <img
                src={occasion.image}
                alt={`${occasion.title} award collection`}
                loading="lazy"
                decoding="async"
                className="image-card__image absolute inset-0 h-full w-full object-contain p-2.5 sm:p-5"
              />
              <div className="absolute inset-x-2 bottom-2 rounded-lg border border-white/20 bg-ink/92 p-2.5 text-cream backdrop-blur-sm sm:inset-x-3 sm:bottom-3 sm:rounded-xl sm:p-4">
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base leading-tight text-cream sm:text-2xl">
                      <span className="sm:hidden">{occasion.short}</span>
                      <span className="hidden sm:inline">{occasion.title}</span>
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-snug text-cream/85 sm:text-sm">
                      {occasion.lede}
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/30 text-cream sm:size-10">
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

      <CeremonialRule index="02" label="Shapes & silhouettes" className="py-2" />

      <section id="award-type" className="scroll-mt-24 border-y border-line bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <Eyebrow>Choose the shape</Eyebrow>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl">Shop by award type</h2>
          <div
            ref={typeGridRef}
            data-reveal-stagger
            className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4"
          >
            {types.map((type) => (
              <Link
                key={type.id}
                to="/shop"
                search={{ type: type.id }}
                className="image-card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-[var(--shadow-border)] sm:grid sm:min-h-52 sm:grid-cols-[42%_58%]"
              >
                <div className="m-2 aspect-[4/3] overflow-hidden rounded-xl bg-paper-deep sm:aspect-auto">
                  <img
                    src={typeImages[type.id]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="image-card__image h-full w-full object-contain p-3"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center px-3 pb-3 pt-1 sm:px-4 sm:py-5">
                  <p className="text-xs font-medium tracking-widest text-brass-deep uppercase">
                    Award type
                  </p>
                  <h3 className="mt-1 font-display text-base leading-tight sm:mt-2 sm:text-2xl">
                    {type.label}
                  </h3>
                  <p className="mt-1 text-xs text-ink-soft sm:mt-2">
                    {filterProducts({ type: type.id }, products).length} pieces
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium sm:mt-4 sm:gap-2 sm:text-sm">
                    Browse <ArrowRight className="size-3.5 sm:size-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CeremonialRule index="03" label="Materials" className="pt-8" />

      <section id="material" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Eyebrow>Choose the finish</Eyebrow>
        <h2 className="mt-2 font-display text-2xl sm:text-4xl">Shop by material</h2>
        <div
          ref={materialGridRef}
          data-reveal-stagger
          className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        >
          {materials.filter((material) => filterProducts({ material: material.id }, products).length > 0).map(
            (material) => (
              <Link
                key={material.id}
                to="/shop"
                search={{ material: material.id }}
                className="image-card overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-[var(--shadow-border)]"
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
                    <span className="mt-1 block text-xs text-ink-soft">
                      {filterProducts({ material: material.id }, products).length} pieces
                    </span>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-brass-deep" />
                </div>
              </Link>
            ),
          )}
        </div>
      </section>
    </div>
  );
}
