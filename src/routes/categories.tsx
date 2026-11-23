import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/ui";
import { MATERIALS, OCCASIONS, PRODUCTS, TYPES, filterProducts } from "@/lib/catalog";

export const Route = createFileRoute("/categories")({
  component: CategoriesPage,
  head: () => ({
    meta: [
      { title: "Award categories · TouchAwards" },
      {
        name: "description",
        content: "Browse awards by occasion, award type, or material.",
      },
    ],
  }),
});

function CategoriesPage() {
  const typeImages: Record<string, string> = {
    crystal: PRODUCTS.find((product) => product.type === "crystal")?.image ?? "/products/AWD-143.webp",
    plaque: PRODUCTS.find((product) => product.type === "plaque")?.image ?? "/products/AWD-231.webp",
    trophy: PRODUCTS.find((product) => product.type === "trophy")?.image ?? "/products/AWD-067-01.webp",
    desk: PRODUCTS.find((product) => product.type === "desk")?.image ?? "/products/AWD-208.webp",
  };

  const materialImages: Record<string, string> = {
    crystal: PRODUCTS.find((product) => product.material === "crystal")?.image ?? "/products/AWD-143.webp",
    glass: PRODUCTS.find((product) => product.material === "glass")?.image ?? "/products/AWD-104.webp",
    acrylic: PRODUCTS.find((product) => product.material === "acrylic")?.image ?? "/products/AWD-187-02.webp",
    wood: PRODUCTS.find((product) => product.material === "wood")?.image ?? "/products/AWD-231.webp",
    metal: PRODUCTS.find((product) => product.material === "metal")?.image ?? "/products/AWD-064.webp",
    marble: PRODUCTS.find((product) => product.material === "marble")?.image ?? "/products/AWD-279.webp",
    mixed: PRODUCTS.find((product) => product.material === "mixed")?.image ?? "/products/AWD-067-01.webp",
  };

  return (
    <div>
      <section className="overflow-hidden border-b border-line bg-paper-deep px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <Eyebrow>Browse by purpose</Eyebrow>
          <h1 className="mt-2 max-w-3xl font-display text-4xl leading-[1.02] sm:text-5xl lg:text-6xl">
            Find the award that fits the moment.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
            Start with the occasion, compare award shapes, or choose the material.
            Every category opens the complete, filterable collection.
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
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-4 text-sm shadow-[var(--shadow-border)]"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section id="occasion" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Choose by occasion</Eyebrow>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">What are you celebrating?</h2>
          </div>
          <Link to="/shop" className="hidden min-h-11 items-center text-sm text-brass-deep underline underline-offset-4 sm:inline-flex">
            View all awards
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OCCASIONS.map((occasion) => (
            <Link
              key={occasion.id}
              to="/shop"
              search={{ occasion: occasion.id }}
              className="group relative min-h-[22rem] overflow-hidden rounded-2xl border border-line/70 bg-ink shadow-[var(--shadow-border)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-border-hover)] sm:min-h-[20rem]"
            >
              <img
                src={occasion.image}
                alt={`${occasion.title} award collection`}
                className="absolute inset-0 h-full w-full object-contain p-5 transition-transform duration-300 group-hover:scale-[1.025]"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/20 bg-ink/92 p-4 text-cream backdrop-blur-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl">{occasion.title}</h3>
                    <p className="mt-1 text-xs text-paper-deep sm:text-sm">{occasion.lede}</p>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/30">
                    <ArrowRight className="size-4" />
                  </span>
                </div>
                <span className="mt-3 block text-xs text-brass-deep">
                  {filterProducts({ occasion: occasion.id }).length} pieces
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="award-type" className="scroll-mt-24 border-y border-line bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <Eyebrow>Choose the shape</Eyebrow>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">Shop by award type</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {TYPES.map((type) => (
              <Link
                key={type.id}
                to="/shop"
                search={{ type: type.id }}
                className="group grid min-h-52 grid-cols-[42%_58%] overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-[var(--shadow-border)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-border-hover)]"
              >
                <div className="m-2 overflow-hidden rounded-xl bg-paper-deep">
                  <img
                    src={typeImages[type.id]}
                    alt=""
                    className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.025]"
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-center px-4 py-5">
                  <p className="text-xs font-medium tracking-widest text-brass-deep uppercase">Award type</p>
                  <h3 className="mt-2 font-display text-xl sm:text-2xl">{type.label}</h3>
                  <p className="mt-2 text-xs text-ink-soft">{filterProducts({ type: type.id }).length} pieces</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium">
                    Browse <ArrowRight className="size-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="material" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Eyebrow>Choose the finish</Eyebrow>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Shop by material</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {MATERIALS.filter((material) => filterProducts({ material: material.id }).length > 0).map((material) => (
            <Link
              key={material.id}
              to="/shop"
              search={{ material: material.id }}
              className="group overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-[var(--shadow-border)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-border-hover)]"
            >
              <div className="m-2 aspect-square overflow-hidden rounded-xl bg-paper-deep">
                <img
                  src={materialImages[material.id]}
                  alt=""
                  className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.025]"
                />
              </div>
              <div className="flex items-center justify-between px-3 pb-3 pt-1 sm:px-4">
                <div>
                  <span className="block font-display text-base sm:text-xl">{material.label}</span>
                  <span className="mt-1 block text-xs text-ink-soft">{filterProducts({ material: material.id }).length} pieces</span>
                </div>
                <ArrowRight className="size-4 shrink-0 text-brass-deep" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
