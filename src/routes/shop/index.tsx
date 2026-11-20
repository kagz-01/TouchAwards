import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ProductCard } from "@/components/product-card";
import {
  BUDGETS,
  MATERIALS,
  OCCASIONS,
  QTY_BANDS,
  TYPES,
  filterProducts,
  sortProducts,
  type ShopQuery,
} from "@/lib/catalog";

const KEYS = [
  "q",
  "occasion",
  "sub",
  "type",
  "material",
  "budget",
  "qty",
  "ready",
  "kenyan",
  "bulk",
  "sort",
] as const;

export const Route = createFileRoute("/shop/")({
  validateSearch: (search: Record<string, unknown>): ShopQuery => {
    const out: ShopQuery = {};
    for (const key of KEYS) {
      const value = search[key];
      if (typeof value === "string" && value) out[key] = value;
    }
    return out;
  },
  component: ShopPage,
  head: () => ({ meta: [{ title: "Shop awards · Touchline Awards" }] }),
});

function ShopPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop/" });
  const list = sortProducts(filterProducts(search), search.sort);
  const occasion = OCCASIONS.find((item) => item.id === search.occasion);

  function patch(next: Partial<ShopQuery>) {
    void navigate({ search: (prev) => ({ ...prev, ...next }) });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-xs tracking-widest text-brass uppercase">The house catalogue</p>
      <h1 className="mt-2 font-display text-4xl">
        {occasion ? occasion.title : search.q ? `Results for “${search.q}”` : "All awards"}
      </h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        {list.length} pieces
        {search.qty ? ` · prices shown for ${QTY_BANDS.find((b) => b.id === search.qty)?.label.toLowerCase() ?? "your quantity"}` : ""}.
        Every one can be engraved. Bulk prices appear on the piece.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_1fr]">
        <aside className="grid content-start gap-4">
          <FilterSelect
            label="Occasion"
            value={search.occasion ?? ""}
            onChange={(occasion) => patch({ occasion, sub: "" })}
            options={OCCASIONS.map((item) => ({ id: item.id, label: item.short }))}
          />
          {occasion ? (
            <FilterSelect
              label="Within that"
              value={search.sub ?? ""}
              onChange={(sub) => patch({ sub })}
              options={occasion.subs}
            />
          ) : null}
          <FilterSelect
            label="Type"
            value={search.type ?? ""}
            onChange={(type) => patch({ type })}
            options={TYPES}
          />
          <FilterSelect
            label="Material"
            value={search.material ?? ""}
            onChange={(material) => patch({ material })}
            options={MATERIALS}
          />
          <FilterSelect
            label="Budget each"
            value={search.budget ?? ""}
            onChange={(budget) => patch({ budget })}
            options={BUDGETS.map((item) => ({ id: item.id, label: item.label }))}
          />
          <FilterSelect
            label="Quantity"
            value={search.qty ?? ""}
            onChange={(qty) => patch({ qty })}
            options={QTY_BANDS.map((item) => ({ id: item.id, label: item.label }))}
          />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={search.ready === "1"}
              onChange={(e) => patch({ ready: e.target.checked ? "1" : "" })}
            />
            Ready from a blank
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={search.kenyan === "1"}
              onChange={(e) => patch({ kenyan: e.target.checked ? "1" : "" })}
            />
            Kenyan in spirit
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={search.bulk === "1"}
              onChange={(e) => patch({ bulk: e.target.checked ? "1" : "" })}
            />
            Strong bulk saving
          </label>
          <button type="button" className="text-left text-sm text-stone underline" onClick={() => void navigate({ search: {} })}>
            Clear filters
          </button>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-end">
            <label className="text-sm text-stone">
              Sort{" "}
              <select
                value={search.sort ?? "best"}
                onChange={(e) => patch({ sort: e.target.value })}
                className="ml-2 min-h-11 border border-line bg-cream px-2"
              >
                <option value="best">Proven first</option>
                <option value="price-asc">Price, low</option>
                <option value="price-desc">Price, high</option>
                <option value="fast">Fastest</option>
              </select>
            </label>
          </div>
          {list.length === 0 ? (
            <div className="border border-line bg-cream p-8">
              <h2 className="font-display text-2xl">Nothing sits in that box.</h2>
              <p className="mt-2 text-sm text-ink-soft">
                Singles start at KSh 1,450 for the Star Plaque. Under KSh 1,500 is a bulk price, usually from about fifty plaques.
                Widen the budget, or tell us the date and we’ll quote a set.
              </p>
              <Link to="/contact" className="mt-4 inline-flex min-h-11 items-center text-sm text-brass-deep underline">
                Request a quote
              </Link>
            </div>
          ) : (
            <div className="grid gap-x-4 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; label: string }[];
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs tracking-widest text-stone uppercase">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full border border-line bg-cream px-2"
      >
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
