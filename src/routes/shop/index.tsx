import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { canonicalUrl } from "@/lib/seo";
import {
  BUDGETS,
  MATERIALS,
  QTY_BANDS,
  TYPES,
  filterProducts,
  sortProducts,
  unitPrice,
  type ShopQuery,
} from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { kes } from "@/lib/utils";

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
  "page",
  "per",
  "bulkPick",
  "selected",
] as const;

export const Route = createFileRoute("/shop/")({
  validateSearch: (search: Record<string, unknown>): ShopQuery => {
    const out: ShopQuery = {};
    for (const key of KEYS) {
      const value = search[key];
      if (typeof value === "string" && value) out[key] = value;
      else if (typeof value === "number" && Number.isFinite(value)) out[key] = String(value);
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
  const list = sortProducts(filterProducts(search, products), search.sort);
  const occasion = occasions.find((item) => item.id === search.occasion);
  const [query, setQuery] = useState(search.q ?? "");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "occasion" | "type" | "material" | "budget">(
    "all",
  );
  const [quickFilterOpen, setQuickFilterOpen] = useState(false);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const gridTopRef = useRef<HTMLDivElement>(null);

  const pageSize =
    search.per === "all"
      ? Math.max(1, list.length)
      : [12, 24, 48].includes(Number(search.per))
        ? Number(search.per)
        : 12;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const currentPage = Math.min(
    totalPages,
    Math.max(1, Number.parseInt(search.page ?? "1", 10) || 1),
  );
  const startIndex = (currentPage - 1) * pageSize;
  const visibleList = list.slice(startIndex, startIndex + pageSize);
  const isBulkPick = search.bulkPick === "1";
  const bulkChosen = isBulkPick ? products.find((p) => p.slug === search.selected) : undefined;

  useEffect(() => {
    if (!quickFilterOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (filterBarRef.current && !filterBarRef.current.contains(event.target as Node)) {
        setQuickFilterOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [quickFilterOpen]);
  const [draft, setDraft] = useState<ShopQuery>(search);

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
    void navigate({
      search: (prev) => ({
        ...prev,
        ...next,
        ...(next.page === undefined ? { page: undefined } : {}),
      }),
    });
  }

  function goToPage(nextPage: number) {
    const clamped = Math.min(totalPages, Math.max(1, nextPage));
    void navigate({
      search: (prev) => ({
        ...prev,
        page: clamped <= 1 ? undefined : String(clamped),
      }),
    });
    gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clear() {
    setQuery("");
    setDraft({});
    void navigate({ search: {} });
  }

  function openFilters(mode: "all" | "occasion" | "type" | "material" | "budget" = "all") {
    if (mode !== "all" && quickFilterOpen && filterMode === mode) {
      setQuickFilterOpen(false);
      return;
    }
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
    void navigate({ search: { ...draft, page: undefined } });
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
      <section className="surface-bar border-b border-line/60 px-4 py-5 backdrop-blur-sm sm:px-6 sm:py-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-brass-deep uppercase">
                Trophies, plaques, flags &amp; custom awards · {list.length} pieces
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-4xl">
                {occasion
                  ? occasion.title
                  : search.q
                    ? `Results for “${search.q}”`
                    : "Shop Awards & Trophies"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => patch({ ready: search.ready === "1" ? "" : "1" })}
                className={
                  search.ready === "1"
                    ? "min-h-9 rounded-full border border-[#c79a32] bg-[#c79a32] px-3.5 text-xs font-semibold text-[#230c0f]"
                    : "surface-card min-h-9 rounded-full border border-line/75 px-3.5 text-xs font-medium text-ink transition-colors hover:border-brass"
                }
              >
                Stocked blanks
              </button>
              <button
                type="button"
                onClick={() => patch({ sort: search.sort === "fast" ? "" : "fast" })}
                className={
                  search.sort === "fast"
                    ? "min-h-9 rounded-full border border-[#c79a32] bg-[#c79a32] px-3.5 text-xs font-semibold text-[#230c0f]"
                    : "surface-card min-h-9 rounded-full border border-line/75 px-3.5 text-xs font-medium text-ink transition-colors hover:border-brass"
                }
              >
                Fastest turnaround
              </button>
              <Link
                to="/custom"
                className="surface-soft inline-flex min-h-9 items-center rounded-full border border-line px-3.5 text-xs font-semibold text-brass-deep no-underline transition-colors hover:border-brass"
              >
                Open Live Studio →
              </Link>
            </div>
          </div>

          <form
            className="mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              patch({ q: query.trim() });
            }}
          >
            <div className="surface-soft flex items-center gap-2 rounded-2xl border border-line/80 p-1.5 pl-4 shadow-2xs transition-colors focus-within:border-brass">
              <Search className="size-4 shrink-0 text-stone" aria-hidden="true" />
              <label className="min-w-0 flex-1">
                <span className="sr-only">Search awards</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by award, flag, lapel pin, occasion, material or SKU..."
                  className="h-10 w-full bg-transparent text-sm text-ink placeholder:text-stone outline-none sm:text-base"
                />
              </label>
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    if (search.q) patch({ q: "" });
                  }}
                  aria-label="Clear search"
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-stone hover:bg-line/30 hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              ) : null}
              <button
                type="submit"
                className="min-h-10 shrink-0 rounded-xl bg-ink px-5 text-sm font-semibold text-cream transition-colors hover:bg-ink-soft"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      <div
        ref={filterBarRef}
        className="surface-bar sticky top-[var(--site-header-height,61px)] z-30 border-b border-line/65 backdrop-blur-md transition-shadow"
      >
        <div className="relative mx-auto max-w-7xl px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Quick filters"
              className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5"
            >
              <FilterChip
                label={occasion ? occasion.short : "Occasion"}
                active={Boolean(search.occasion)}
                hasDropdown
                open={quickFilterOpen && filterMode === "occasion"}
                onClick={() => openFilters("occasion")}
              />
              <FilterChip
                label={
                  search.type
                    ? (TYPES.find((item) => item.id === search.type)?.label ?? "Type")
                    : "Award type"
                }
                active={Boolean(search.type)}
                hasDropdown
                open={quickFilterOpen && filterMode === "type"}
                onClick={() => openFilters("type")}
              />
              <FilterChip
                label={
                  search.material
                    ? (MATERIALS.find((item) => item.id === search.material)?.label ?? "Material")
                    : "Material"
                }
                active={Boolean(search.material)}
                hasDropdown
                open={quickFilterOpen && filterMode === "material"}
                onClick={() => openFilters("material")}
              />
              <FilterChip
                label={search.budget ? "Budget set" : "Budget"}
                active={Boolean(search.budget)}
                hasDropdown
                open={quickFilterOpen && filterMode === "budget"}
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
              className="surface-card inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-line/75 px-3.5 text-sm font-medium text-ink shadow-2xs transition-colors hover:border-brass sm:px-4"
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
            <div className="absolute top-full left-4 z-30 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:left-6 sm:w-80">
              <div className="surface-card overflow-hidden rounded-2xl border border-line shadow-xl">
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
      </div>

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        {active.length > 0 ? (
          <div className="mb-5 flex flex-wrap items-center gap-2">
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

        <div ref={gridTopRef} className="mt-2 scroll-mt-36">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {list.length === 0 ? (
                <span>0 awards</span>
              ) : (
                <>
                  Showing{" "}
                  <span className="font-mono font-medium text-ink">
                    {startIndex + 1}–{Math.min(list.length, startIndex + visibleList.length)}
                  </span>{" "}
                  of <span className="font-mono font-medium text-ink">{list.length}</span>{" "}
                  {list.length === 1 ? "award" : "awards"}
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="text-sm text-stone">
                <span className="mr-1.5 hidden sm:inline">Show</span>
                <select
                  value={search.per ?? "12"}
                  onChange={(event) => patch({ per: event.target.value })}
                  aria-label="Awards per page"
                  className="surface-card min-h-10 rounded-xl border border-line/75 px-3 text-ink shadow-2xs"
                >
                  <option value="12">12 / page</option>
                  <option value="24">24 / page</option>
                  <option value="48">48 / page</option>
                  <option value="all">Show all ({list.length})</option>
                </select>
              </label>
              <label className="text-sm text-stone">
                <span className="mr-1.5 hidden sm:inline">Sort</span>
                <select
                  value={search.sort ?? "best"}
                  onChange={(event) => patch({ sort: event.target.value })}
                  aria-label="Sort awards"
                  className="surface-card min-h-10 rounded-xl border border-line/75 px-3 text-ink shadow-2xs"
                >
                  <option value="best">Recommended</option>
                  <option value="price-asc">Price, low</option>
                  <option value="price-desc">Price, high</option>
                  <option value="fast">Fastest</option>
                </select>
              </label>
            </div>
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
            <>
              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {visibleList.map((product) => (
                  <ProductCard
                    key={product.slug}
                    product={product}
                    bulkSelected={isBulkPick && bulkChosen?.slug === product.slug}
                    onBulkSelect={
                      isBulkPick
                        ? (picked) => patch({ selected: picked.slug, page: search.page })
                        : undefined
                    }
                  />
                ))}
              </div>

              {totalPages > 1 ? (
                <nav
                  aria-label="Shop pages"
                  className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-line/60 pt-6 sm:flex-row"
                >
                  <p className="text-xs font-medium text-stone sm:text-sm">
                    Page <span className="font-mono text-ink">{currentPage}</span> of{" "}
                    <span className="font-mono text-ink">{totalPages}</span> · Viewing{" "}
                    <span className="font-mono text-ink">
                      {startIndex + 1}–{Math.min(list.length, startIndex + visibleList.length)}
                    </span>{" "}
                    of {list.length} awards
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => goToPage(currentPage - 1)}
                      className="surface-card inline-flex min-h-10 items-center gap-1 rounded-xl border border-line/75 px-3 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-brass disabled:cursor-not-allowed disabled:opacity-45 sm:px-3.5 sm:text-sm"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                      Previous
                    </button>

                    {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                      (pageNumber) => {
                        const isCurrent = pageNumber === currentPage;
                        return (
                          <button
                            key={pageNumber}
                            type="button"
                            onClick={() => goToPage(pageNumber)}
                            aria-current={isCurrent ? "page" : undefined}
                            aria-label={`Page ${pageNumber}`}
                            className={
                              isCurrent
                                ? "inline-flex size-10 items-center justify-center rounded-xl border border-ink bg-ink font-mono text-sm font-semibold text-cream shadow-2xs"
                                : "surface-card inline-flex size-10 items-center justify-center rounded-xl border border-line/75 font-mono text-sm font-medium text-ink shadow-2xs transition-colors hover:border-brass"
                            }
                          >
                            {pageNumber}
                          </button>
                        );
                      },
                    )}

                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => goToPage(currentPage + 1)}
                      className="surface-card inline-flex min-h-10 items-center gap-1 rounded-xl border border-line/75 px-3 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-brass disabled:cursor-not-allowed disabled:opacity-45 sm:px-3.5 sm:text-sm"
                    >
                      Next
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              ) : null}
            </>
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
      {isBulkPick ? (
        <div className="fixed inset-x-3 bottom-4 z-40 mx-auto max-w-2xl sm:inset-x-6">
          <div className="hero-obsidian-stage flex items-center justify-between gap-3 rounded-2xl border border-[#e5bf68]/45 p-3 text-[#fff8eb] shadow-[0_18px_46px_rgb(15_6_8/45%)] backdrop-blur-md sm:px-4">
            {bulkChosen ? (
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={bulkChosen.image}
                  alt={bulkChosen.name}
                  className="size-12 shrink-0 rounded-xl bg-white object-contain p-1"
                />
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-wider text-[#f2d58e] uppercase">
                    Selected for Bulk Order
                  </p>
                  <p className="truncate font-display text-sm font-medium text-[#fff8eb] sm:text-base">
                    {bulkChosen.name}
                  </p>
                  <p className="text-xs text-[#fff8eb]/70 tabular-nums">
                    From {kes(unitPrice(bulkChosen, 5))} (5+ pcs)
                  </p>
                </div>
              </div>
            ) : (
              <div className="min-w-0 pl-1">
                <p className="font-mono text-[10px] tracking-wider text-[#f2d58e] uppercase">
                  Bulk Order Mode
                </p>
                <p className="text-xs text-[#fff8eb]/85 sm:text-sm">
                  Tap any award card to select it for your bulk order.
                </p>
              </div>
            )}

            <div className="flex shrink-0 items-center gap-2">
              {bulkChosen ? (
                <Link
                  to="/bulk"
                  search={{ slug: bulkChosen.slug, step: "2" }}
                  className="brass-sheen inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#c79a32] px-4 text-xs font-bold text-[#230c0f] no-underline shadow-sm hover:bg-[#d8ab43] sm:text-sm"
                >
                  Continue Bulk Order
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/bulk"
                  className="inline-flex min-h-10 items-center rounded-xl border border-white/25 px-3 text-xs font-semibold text-[#fff8eb] no-underline hover:border-[#e5bf68]"
                >
                  Back to Bulk
                </Link>
              )}
              <button
                type="button"
                onClick={() => patch({ bulkPick: "", selected: "" })}
                aria-label="Exit bulk selection mode"
                className="grid size-9 place-items-center rounded-xl border border-white/15 text-[#fff8eb]/70 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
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
  hasDropdown = false,
  open = false,
  onClick,
}: {
  label: string;
  active: boolean;
  hasDropdown?: boolean;
  open?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={hasDropdown ? open : undefined}
      className={
        active
          ? "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-ink bg-ink px-4 text-sm font-medium text-cream shadow-2xs"
          : open
            ? "surface-card inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-brass px-4 text-sm font-medium text-ink shadow-2xs"
            : "surface-card inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-line/75 px-4 text-sm font-medium text-ink shadow-2xs transition-colors hover:border-brass"
      }
    >
      <span>{label}</span>
      {hasDropdown ? (
        <ChevronDown
          className={
            open
              ? "size-3.5 rotate-180 opacity-100 transition-transform duration-200"
              : "size-3.5 opacity-65 transition-transform duration-200"
          }
          aria-hidden="true"
        />
      ) : null}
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
