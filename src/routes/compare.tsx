import { createFileRoute, Link } from "@tanstack/react-router";
import { BackLink } from "@/components/ui";
import { getProduct, materialLabel, typeLabel, unitPrice } from "@/lib/catalog";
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

const ROWS: { label: string; value: (slug: string) => string }[] = [
  { label: "From", value: (slug) => kes(unitPrice(getProduct(slug)!, 1)) },
  { label: "At 10", value: (slug) => kes(unitPrice(getProduct(slug)!, 10)) },
  { label: "At 25", value: (slug) => kes(unitPrice(getProduct(slug)!, 25)) },
  { label: "Material", value: (slug) => materialLabel(getProduct(slug)!.material) },
  { label: "Type", value: (slug) => typeLabel(getProduct(slug)!.type) },
  { label: "After proof", value: (slug) => `${getProduct(slug)!.lead} working days` },
  { label: "Stocked blank", value: (slug) => (getProduct(slug)!.ready ? "Yes" : "Made to order") },
  { label: "Kenyan in spirit", value: (slug) => (getProduct(slug)!.kenyan ? "Yes" : "No") },
  { label: "Ideal for", value: (slug) => getProduct(slug)!.ideal },
];

function ComparePage() {
  const ready = useShopReady();
  const slugs = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const products = slugs.map((slug) => getProduct(slug)).filter((item) => item != null);

  if (!ready) return <p className="px-4 py-16 text-sm text-stone">Opening the comparison…</p>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <BackLink to="/shop" label="Back to shop" className="mb-4" />
      <h1 className="font-display text-4xl">Compare</h1>
      <p className="mt-2 text-sm text-ink-soft">Up to three. The middle price is usually the one a committee can defend.</p>
      {products.length === 0 ? (
        <p className="mt-8">
          Nothing selected. Tick Compare on a piece in the <Link to="/shop" className="underline">shop</Link>.
        </p>
      ) : (
        <div className={`mt-8 grid gap-4 ${products.length > 1 ? "sm:grid-cols-2" : ""} ${products.length > 2 ? "lg:grid-cols-3" : ""}`}>
          {products.map((product) => (
            <article key={product.slug} className="border border-line bg-cream">
              <img src={product.image} alt="" className="aspect-[4/5] w-full object-contain p-3" />
              <div className="border-t border-line p-4">
                <h2 className="font-display text-2xl">{product.name}</h2>
                <dl className="mt-3 grid gap-2 text-sm">
                  {ROWS.map((row) => (
                    <div key={row.label}>
                      <dt className="text-xs tracking-widest text-stone uppercase">{row.label}</dt>
                      <dd>{row.value(product.slug)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/shop/$slug"
                    params={{ slug: product.slug }}
                    hash="engrave"
                    className="inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream"
                  >
                    Engrave
                  </Link>
                  <button type="button" className="min-h-11 text-sm underline" onClick={() => toggle(product.slug)}>
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
