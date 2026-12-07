import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarCheck2, Check, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { canonicalUrl } from "@/lib/seo";
import {
  BUDGETS,
  MATERIALS,
  QTY_BANDS,
  TYPES,
  filterProducts,
  sortProducts,
  type ShopQuery,
} from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { useShop } from "@/lib/store";
import { formatDay, readyDate } from "@/lib/utils";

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
  head: () => ({
    meta: [
      { title: "Shop Trophies & Awards in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Browse trophies, plaques and custom awards for schools, teams and special occasions. Filter by type, material and budget, then add personalisation details.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/shop") }],
  }),
});

function ShopPage() {
  const search = Route.useSearch();
  const { products, occasions } = useCatalog();
  const navigate = useNavigate({ from: "/shop/" });
  const draftShop = useShop((s) => s.draft);
  const setShopDraft = useShop((s) => s.setDraft);
  const list = sortProducts(filterProducts(search, products), search.sort);
  const occasion = occasions.find((item) => item.id === search.occasion);
  const [query, setQuery] = useState(search.q ?? "");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "occasion" | "type" | "material" | "budget">(
    "all",
  );
  const [quickFilterOpen, setQuickFilterOpen] = useState(false);
  const [draft, setDraft] = useState<ShopQuery>(search);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const savedEvent =
    mounted && draftShop.eventDate ? new Date(`${draftShop.eventDate}T12:00:00`) : null;
  const onTimeInList = savedEvent
    ? list.filter((product) => readyDate(product.lead, draftShop.place) <= savedEvent).length
    : 0;

  useEffect(() => {
    if (!filterOpen && !quickFilterOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setFilterOpen(false);
        setQuickFilterOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [filterOpen, quickFilterOpen]);

  function patch(next: Partial<ShopQuery>) {
    void navigate({ search: (prev) => ({ ...prev, ...next }) });
  }

  function clear() {
    setQuery("");
    setDraft({});
    void navigate({ search: {} });
  }

  function openFilters(mode: "all" | "occasion" | "type" | "material" | "budget" = "all") {
    setDraft(search);
    setFilterMode(mode);
    if (mode === "all") {
      setQuickFilterOpen(false);
      setFilterOpen(true);
    } else {
      setFilterOpen(false);
      setQuickFilterOpen(true);
    }
  }

  function applyFilters() {
    void navigate({ search: draft });
    setFilterOpen(false);
  }

  const active = [
    search.q ? { key: "q", label: `“${search.q}”` } : null,
    occasion ? { key: "occasion", label: occasion.short } : null,
    search.sub
      ? {
          key: "sub",
          label: occasion?.subs.find((item) => item.id === search.sub)?.label ?? search.sub,
        }
      : null,
    search.type
      ? {
          key: "type",
          label: TYPES.find((item) => item.id === search.type)?.label ?? search.type,
        }
      : null,
    search.material
      ? {
          key: "material",
          label: MATERIALS.find((item) => item.id === search.material)?.label ?? search.material,
        }
      : null,
    search.budget
      ? {
          key: "budget",
          label: BUDGETS.find((item) => item.id === search.budget)?.label ?? search.budget,
        }
      : null,
    search.qty
      ? {
          key: "qty",
          label: QTY_BANDS.find((item) => item.id === search.qty)?.label ?? search.qty,
        }
      : null,
    search.ready === "1" ? { key: "ready", label: "Ready from a blank" } : null,
    search.kenyan === "1" ? { key: "kenyan", label: "Kenyan" } : null,
    search.bulk === "1" ? { key: "bulk", label: "Bulk saving" } : null,
  ].filter((item): item is { key: keyof ShopQuery; label: string } => item !== null);

  function removeFilter(key: keyof ShopQuery) {
    patch({
      [key]: "",
      ...(key === "occasion" ? { sub: "" } : {}),
    } as Partial<ShopQuery>);
  }

  const draftList = sortProducts(filterProducts(draft, products), draft.sort);

  return (
    <div>
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-8 sm:px-6 sm:py-12">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-xs font-medium tracking-[0.2em] text-[#f2d58e] uppercase">
                Trophies, plaques &amp; custom awards · {list.length} shown
              </p>
              <h1 className="mt-2 font-display text-3xl text-[#fff8eb] sm:text-5xl">
                {occasion
                  ? occasion.title
                  : search.q
                    ? `Results for “${search.q}”`
                    : "Find the right award"}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
                Browse awards for teams, schools and special occasions. Narrow the collection by
                occasion, silhouette, material or budget.
              </p>
            </div>

            <div className="rounded-2xl border border-white/18 bg-white/6 p-3.5 text-[#fff8eb] backdrop-blur-md sm:min-w-76">
              <label className="flex flex-col gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#f2d58e] uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck2 className="size-3.5" aria-hidden="true" />
                  Event date check
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={mounted ? draftShop.eventDate : ""}
                    onChange={(event) => setShopDraft({ eventDate: event.target.value })}
                    className="min-h-10 flex-1 rounded-lg border border-white/25 bg-[#16090b] px-2.5 text-sm font-sans font-normal normal-case text-[#fff8eb] scheme-dark"
                  />
                  {savedEvent ? (
                    <button
                      type="button"
                      onClick={() => setShopDraft({ eventDate: "" })}
                      className="min-h-10 rounded-lg border border-white/20 px-2.5 text-xs font-sans normal-case text-[#fff8eb]/80 hover:border-[#e5bf68]"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </label>
              <p className="mt-2 font-sans text-xs text-[#fff8eb]/80">
                {savedEvent ? (
                  <>
                    <strong className="font-semibold text-[#f2d58e]">{onTimeInList}</strong> of{" "}
                    {list.length} shown {list.length === 1 ? "piece" : "pieces"} arrive by{" "}
                    {formatDay(savedEvent)} after proof.
                  </>
                ) : (
                  "Set your event date to highlight awards that finish engraving on time."
                )}
              </p>
              {savedEvent && search.sort !== "fast" ? (
                <button
                  type="button"
                  onClick={() => patch({ sort: "fast" })}
                  className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-[#e5bf68]/45 bg-[#c79a32] px-3 font-sans text-xs font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
                >
                  Sort fastest first
                </button>
              ) : null}
            </div>
          </div>

          <form
            className="mt-6"
            onSubmit={(event) => {
              event.preventDefault();
              patch({ q: query.trim() });
            }}
          >
            <label className="relative block">
              <span className="sr-only">Search awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#fff8eb]/55" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by award, occasion, material or name"
                className="min-h-13 w-full rounded-xl border border-white/20 bg-[#140709]/85 py-3 pr-24 pl-12 text-base text-[#fff8eb] placeholder:text-[#fff8eb]/50 outline-none transition-colors focus:border-[#e5bf68]"
              />
              <button
                type="submit"
                className="brass-sheen absolute top-1/2 right-2 min-h-10 -translate-y-1/2 rounded-lg bg-[#c79a32] px-4 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
              >
                Search
              </button>
            </label>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="relative">
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Quick filters"
              className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1"
            >
              <FilterChip
                label={occasion ? occasion.short : "Occasion"}
                active={Boolean(search.occasion)}
                onClick={() => openFilters("occasion")}
              />
              <FilterChip
                label={
                  search.type
                    ? (TYPES.find((item) => item.id === search.type)?.label ?? "Type")
                    : "Award type"
                }
                active={Boolean(search.type)}
                onClick={() => openFilters("type")}
              />
              <FilterChip
                label={
                  search.material
                    ? (MATERIALS.find((item) => item.id === search.material)?.label ?? "Material")
                    : "Material"
                }
                active={Boolean(search.material)}
                onClick={() => openFilters("material")}
              />
              <FilterChip
                label={search.budget ? "Budget set" : "Budget"}
                active={Boolean(search.budget)}
                onClick={() => openFilters("budget")}
              />
              <FilterChip
                label="Stocked blanks"
                active={search.ready === "1"}
                onClick={() => patch({ ready: search.ready === "1" ? "" : "1" })}
              />
              <FilterChip
                label="Bulk saving"
                active={search.bulk === "1"}
                onClick={() => patch({ bulk: search.bulk === "1" ? "" : "1" })}
              />
            </div>
            <button
              type="button"
              onClick={() => openFilters("all")}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-cream px-3.5 text-sm font-medium transition-colors hover:border-brass sm:px-4"
            >
              <SlidersHorizontal className="size-4" />
              Filters
              {active.length > 0 ? (
                <span className="grid size-5 place-items-center rounded-full bg-brass text-xs font-semibold text-[#26090c]">
                  {active.length}
                </span>
              ) : null}
            </button>
          </div>

          {quickFilterOpen ? (
            <div className="absolute top-full left-0 z-30 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-80">
              <div className="crystal-glass overflow-hidden rounded-2xl border shadow-(--shadow-border-hover)">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <p className="font-display text-lg">
                    {filterMode === "occasion"
                      ? "Choose occasion"
                      : filterMode === "type"
                        ? "Choose award type"
                        : filterMode === "material"
                          ? "Choose material"
                          : "Choose budget"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuickFilterOpen(false)}
                    className="grid size-10 place-items-center"
                    aria-label="Close filter options"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto p-2">
                  {filterMode === "occasion"
                    ? [
                        { id: "", label: "Any occasion" },
                        ...occasions.map((item) => ({ id: item.id, label: item.title })),
                      ].map((item) => (
                        <QuickOption
                          key={item.id || "any"}
                          label={item.label}
                          selected={(search.occasion ?? "") === item.id}
                          onClick={() => {
                            patch({ occasion: item.id, sub: "" });
                            setQuickFilterOpen(false);
                          }}
                        />
                      ))
                    : filterMode === "type"
                      ? [{ id: "", label: "Any award type" }, ...TYPES].map((item) => (
                          <QuickOption
                            key={item.id || "any"}
                            label={item.label}
                            selected={(search.type ?? "") === item.id}
                            onClick={() => {
                              patch({ type: item.id });
                              setQuickFilterOpen(false);
                            }}
                          />
                        ))
                      : filterMode === "material"
                        ? [{ id: "", label: "Any material" }, ...MATERIALS].map((item) => (
                            <QuickOption
                              key={item.id || "any"}
                              label={item.label}
                              selected={(search.material ?? "") === item.id}
                              onClick={() => {
                                patch({ material: item.id });
                                setQuickFilterOpen(false);
                              }}
                            />
                          ))
                        : [{ id: "", label: "Any budget" }, ...BUDGETS].map((item) => (
                            <QuickOption
                              key={item.id || "any"}
                              label={item.label}
                              selected={(search.budget ?? "") === item.id}
                              onClick={() => {
                                patch({ budget: item.id });
                                setQuickFilterOpen(false);
                              }}
                            />
                          ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {active.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {active.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => removeFilter(item.key)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-brass/50 bg-cream px-3 text-sm"
                aria-label={`Remove ${item.label} filter`}
              >
                {item.label}
                <X className="size-3.5" />
              </button>
            ))}
            <button
              type="button"
              onClick={clear}
              className="min-h-10 px-2 text-sm text-ink-soft underline underline-offset-4"
            >
              Clear all
            </button>
          </div>
        ) : null}

        <div className="mt-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm text-ink-soft">
              <span className="font-mono font-medium text-ink">{list.length}</span>{" "}
              {list.length === 1 ? "piece" : "pieces"}
            </p>
            <label className="text-sm text-stone">
              <span className="mr-2 hidden sm:inline">Sort</span>
              <select
                value={search.sort ?? "best"}
                onChange={(event) => patch({ sort: event.target.value })}
                className="min-h-11 rounded-xl border border-line bg-cream px-3 text-ink"
              >
                <option value="best">Recommended</option>
                <option value="price-asc">Price, low</option>
                <option value="price-desc">Price, high</option>
                <option value="fast">Fastest</option>
              </select>
            </label>
          </div>
          {list.length === 0 ? (
            <div className="rounded-2xl border border-line bg-cream p-8 shadow-(--shadow-border)">
              <h2 className="font-display text-2xl">No awards match those filters yet.</h2>
              <p className="mt-2 max-w-xl text-sm text-ink-soft">
                Try removing a filter or widening your budget. Ordering for a group? Share your
                quantity and event date and we can prepare bespoke options.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={clear}
                  className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-cream"
                >
                  Reset all filters
                </button>
                <Link
                  to="/contact"
                  className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium text-ink hover:border-brass"
                >
                  Request a quote
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4">
              {list.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {filterOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end bg-black/55 backdrop-blur-xs sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label="Filter awards"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setFilterOpen(false);
          }}
        >
          <div className="max-h-[92svh] w-full overflow-y-auto border-t border-line bg-cream sm:max-h-none sm:max-w-md sm:border-t-0 sm:border-l">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-cream px-4 py-3 sm:px-6">
              <h2 className="font-display text-2xl">
                {filterMode === "occasion"
                  ? "Choose an occasion"
                  : filterMode === "type"
                    ? "Choose award type"
                    : filterMode === "material"
                      ? "Choose material"
                      : filterMode === "budget"
                        ? "Choose budget"
                        : "Filter awards"}
              </h2>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="grid size-11 place-items-center border border-line"
                aria-label="Close filters"
              >
                <X className="size-5" />
              </button>
            </div>

            {filterMode !== "all" ? (
              <div className="grid gap-2 px-4 py-5 sm:px-6">
                {filterMode === "occasion"
                  ? [
                      { id: "", label: "Any occasion", count: undefined },
                      ...occasions.map((item) => ({
                        id: item.id,
                        label: item.title,
                        count: filterProducts({ ...search, occasion: item.id }, products).length,
                      })),
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          patch({ occasion: item.id, sub: "" });
                          setFilterOpen(false);
                        }}
                        className={
                          (search.occasion ?? "") === item.id
                            ? "flex min-h-14 items-center justify-between border border-ink bg-ink px-4 text-left text-sm text-cream"
                            : "flex min-h-14 items-center justify-between border border-line bg-cream px-4 text-left text-sm"
                        }
                      >
                        <span>{item.label}</span>
                        {item.count !== undefined ? (
                          <span className="text-xs opacity-75">{item.count}</span>
                        ) : null}
                      </button>
                    ))
                  : filterMode === "type"
                    ? [{ id: "", label: "Any award type" }, ...TYPES].map((item) => (
                        <button
                          key={item.id || "any"}
                          type="button"
                          onClick={() => {
                            patch({ type: item.id });
                            setFilterOpen(false);
                          }}
                          className={
                            (search.type ?? "") === item.id
                              ? "flex min-h-14 items-center border border-ink bg-ink px-4 text-left text-sm text-cream"
                              : "flex min-h-14 items-center border border-line bg-cream px-4 text-left text-sm"
                          }
                        >
                          {item.label}
                        </button>
                      ))
                    : filterMode === "material"
                      ? [{ id: "", label: "Any material" }, ...MATERIALS].map((item) => (
                          <button
                            key={item.id || "any"}
                            type="button"
                            onClick={() => {
                              patch({ material: item.id });
                              setFilterOpen(false);
                            }}
                            className={
                              (search.material ?? "") === item.id
                                ? "flex min-h-14 items-center border border-ink bg-ink px-4 text-left text-sm text-cream"
                                : "flex min-h-14 items-center border border-line bg-cream px-4 text-left text-sm"
                            }
                          >
                            {item.label}
                          </button>
                        ))
                      : [
                          { id: "", label: "Any budget" },
                          ...BUDGETS.map((item) => ({ id: item.id, label: item.label })),
                        ].map((item) => (
                          <button
                            key={item.id || "any"}
                            type="button"
                            onClick={() => {
                              patch({ budget: item.id });
                              setFilterOpen(false);
                            }}
                            className={
                              (search.budget ?? "") === item.id
                                ? "flex min-h-14 items-center border border-ink bg-ink px-4 text-left text-sm text-cream"
                                : "flex min-h-14 items-center border border-line bg-cream px-4 text-left text-sm"
                            }
                          >
                            {item.label}
                          </button>
                        ))}
              </div>
            ) : (
              <>
                <div className="grid gap-5 px-4 py-5 sm:px-6">
                  <FilterSelect
                    label="Occasion"
                    value={draft.occasion ?? ""}
                    onChange={(occasion) => setDraft((prev) => ({ ...prev, occasion, sub: "" }))}
                    options={occasions.map((item) => ({ id: item.id, label: item.short }))}
                  />
                  {draft.occasion ? (
                    <FilterSelect
                      label="Within that occasion"
                      value={draft.sub ?? ""}
                      onChange={(sub) => setDraft((prev) => ({ ...prev, sub }))}
                      options={occasions.find((item) => item.id === draft.occasion)?.subs ?? []}
                    />
                  ) : null}
                  <FilterSelect
                    label="Award type"
                    value={draft.type ?? ""}
                    onChange={(type) => setDraft((prev) => ({ ...prev, type }))}
                    options={TYPES}
                  />
                  <FilterSelect
                    label="Material"
                    value={draft.material ?? ""}
                    onChange={(material) => setDraft((prev) => ({ ...prev, material }))}
                    options={MATERIALS}
                  />
                  <FilterSelect
                    label="Budget each"
                    value={draft.budget ?? ""}
                    onChange={(budget) => setDraft((prev) => ({ ...prev, budget }))}
                    options={BUDGETS.map((item) => ({ id: item.id, label: item.label }))}
                  />
                  <FilterSelect
                    label="Quantity"
                    value={draft.qty ?? ""}
                    onChange={(qty) => setDraft((prev) => ({ ...prev, qty }))}
                    options={QTY_BANDS.map((item) => ({ id: item.id, label: item.label }))}
                  />
                  <div className="grid gap-2 border-t border-line pt-5">
                    {[
                      ["ready", "Ready from a blank"],
                      ["kenyan", "Kenyan in spirit"],
                      ["bulk", "Strong bulk saving"],
                    ].map(([key, label]) => (
                      <label key={key} className="flex min-h-11 items-center gap-3 text-sm">
                        <input
                          type="checkbox"
                          checked={draft[key as keyof ShopQuery] === "1"}
                          onChange={(event) =>
                            setDraft((prev) => ({
                              ...prev,
                              [key]: event.target.checked ? "1" : "",
                            }))
                          }
                          className="size-5 accent-(--color-brass)"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="sticky bottom-0 grid grid-cols-[auto_1fr] gap-3 border-t border-line bg-cream p-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setDraft({ q: draft.q, sort: draft.sort })}
                    className="min-h-12 border border-line px-4 text-sm"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={applyFilters}
                    className="min-h-12 bg-ink px-4 text-sm text-cream"
                  >
                    Show {draftList.length} {draftList.length === 1 ? "piece" : "pieces"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function QuickOption({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        selected
          ? "flex min-h-12 w-full items-center justify-between rounded-xl bg-ink px-3 text-left text-sm text-cream"
          : "flex min-h-12 w-full items-center justify-between rounded-xl px-3 text-left text-sm hover:bg-paper"
      }
    >
      <span>{label}</span>
      {selected ? <Check className="size-4" /> : null}
    </button>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "inline-flex min-h-11 shrink-0 items-center rounded-full border border-ink bg-ink px-4 text-sm font-medium text-cream"
          : "inline-flex min-h-11 shrink-0 items-center rounded-full border border-line bg-cream px-4 text-sm transition-colors hover:border-brass"
      }
    >
      {label}
    </button>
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
        className="min-h-11 w-full rounded-xl border border-line bg-cream px-3"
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
