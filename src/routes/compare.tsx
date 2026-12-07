import { createFileRoute, Link } from "@tanstack/react-router";
import { BackLink } from "@/components/ui";
import { getProduct, materialLabel, typeLabel, unitPrice, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { useShop, useShopReady } from "@/lib/store";
import { kes } from "@/lib/utils";

export const Route = createFileRoute("/compare")({
  component: ComparePage,
  head: () => ({
    meta: [
      { title: "Compare awards · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function comparisonRows(product: Product) {
  return [
    { label: "From", value: kes(unitPrice(product, 1)) },
    { label: "At 10", value: kes(unitPrice(product, 10)) },
    { label: "At 25", value: kes(unitPrice(product, 25)) },
    { label: "Material", value: materialLabel(product.material) },
    { label: "Type", value: typeLabel(product.type) },
    { label: "After proof", value: `${product.lead} working days` },
    { label: "Stocked blank", value: product.ready ? "Yes" : "Made to order" },
    { label: "Kenyan in spirit", value: product.kenyan ? "Yes" : "No" },
    { label: "Ideal for", value: product.ideal },
  ];
}

function ComparePage() {
  const { products: catalogProducts } = useCatalog();
  const ready = useShopReady();
  const slugs = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const products = slugs
    .map((slug) => getProduct(slug, catalogProducts))
    .filter((item) => item != null);

  if (!ready) return <p className="px-4 py-16 text-sm text-stone">Opening the comparison…</p>;

  const fastestLead = products.length ? Math.min(...products.map((p) => p.lead)) : Infinity;
  const lowestBulk = products.length
    ? Math.min(...products.map((p) => unitPrice(p, 25)))
    : Infinity;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <BackLink to="/shop" label="Back to shop" className="mb-4" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Compare</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Up to three shortlisted pieces side by side. The middle price is usually the one a
            committee can defend.
          </p>
        </div>
        {products.length > 1 ? (
          <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-cream px-4 py-2.5 text-xs">
            <span>
              Fastest turnout:{" "}
              <strong className="font-mono text-ink">{fastestLead}d after proof</strong>
            </span>
            <span aria-hidden="true" className="text-stone">
              ·
            </span>
            <span>
              Lowest at 25+:{" "}
              <strong className="font-mono text-brass-deep">{kes(lowestBulk)}</strong>
            </span>
          </div>
        ) : null}
      </div>
      {products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line bg-cream p-6">
          <p className="text-sm text-ink-soft">
            Nothing selected yet. Tap <strong className="font-medium text-ink">Compare</strong> on
            any award card in the{" "}
            <Link to="/shop" className="underline underline-offset-4">
              shop
            </Link>
            .
          </p>
        </div>
      ) : (
        <div
          className={`mt-8 grid gap-4 ${products.length > 1 ? "sm:grid-cols-2" : ""} ${products.length > 2 ? "lg:grid-cols-3" : ""}`}
        >
          {products.map((product) => {
            const isFastest = products.length > 1 && product.lead === fastestLead;
            const isBestBulk = products.length > 1 && unitPrice(product, 25) === lowestBulk;
            return (
              <article
                key={product.slug}
                className="image-card spotlight-card flex flex-col overflow-hidden rounded-2xl border border-line bg-cream shadow-(--shadow-border)"
              >
                <div className="relative bg-paper-deep">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="image-card__image aspect-4/5 w-full object-contain p-4"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {isFastest ? (
                      <span className="rounded-full bg-ink px-2.5 py-1 font-mono text-xs font-medium text-cream">
                        Fastest ({product.lead}d)
                      </span>
                    ) : null}
                    {isBestBulk ? (
                      <span className="crystal-glass rounded-full border px-2.5 py-1 font-mono text-xs font-medium text-brass-deep">
                        Lowest at 25+
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-1 flex-col border-t border-line p-4 sm:p-5">
                  <h2 className="font-display text-2xl">{product.name}</h2>
                  <dl className="mt-4 grid gap-2.5 text-sm">
                    {comparisonRows(product).map((row) => (
                      <div key={row.label} className="border-b border-line/60 pb-2 last:border-b-0">
                        <dt className="text-[11px] font-medium tracking-widest text-stone uppercase">
                          {row.label}
                        </dt>
                        <dd className="mt-0.5 tabular-nums text-ink">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                    <Link
                      to="/shop/$slug"
                      params={{ slug: product.slug }}
                      hash="engrave"
                      className="brass-sheen inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-ink px-4 text-sm font-medium text-cream"
                    >
                      Personalise &amp; engrave
                    </Link>
                    <button
                      type="button"
                      className="min-h-11 rounded-lg border border-line px-3 text-sm text-ink-soft hover:border-brass hover:text-ink"
                      onClick={() => toggle(product.slug)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
