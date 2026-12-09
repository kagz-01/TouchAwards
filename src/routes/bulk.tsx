import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  PackageCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow, Field, TextArea, TextInput } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { QTY_BREAKS, getProduct, lineTotal, unitPrice, type FontId } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { blankEngraving, useShop } from "@/lib/store";
import { canonicalUrl } from "@/lib/seo";
import { cn, kes } from "@/lib/utils";

export const Route = createFileRoute("/bulk")({
  validateSearch: (raw: Record<string, unknown>): { slug?: string } => ({
    slug: typeof raw.slug === "string" && raw.slug.trim() ? raw.slug.trim() : undefined,
  }),
  component: BulkPage,
  head: () => ({
    meta: [
      { title: "Bulk Trophies & Awards Quotes in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Plan an award order for your team, school or organisation. Add shared wording and recipient names, see a quantity estimate, or request a written quote.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/bulk") }],
  }),
});

const MAX_BULK_NAMES = 500;
const MAX_NAME_LENGTH = 24;

const SAMPLE_ROSTER = [
  "Amina Hassan",
  "Brian Ochieng",
  "Wanjiku Njeri",
  "David Kiprop",
  "Faith Muthoni",
  "Samuel Mutua",
  "Grace Atieno",
  "Kevin Kamau",
  "Zainab Mohamed",
  "Peter Njoroge",
  "Lydia Chebet",
  "Victor Mwangi",
].join("\n");

function parseNames(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/\t|,/)[0]?.trim() ?? "")
    .filter(Boolean);
}

function BulkPage() {
  const { products, packs } = useCatalog();
  const { slug: requestedSlug } = Route.useSearch();
  const addLine = useShop((s) => s.addLine);
  const [slug, setSlug] = useState(
    () => (requestedSlug && getProduct(requestedSlug, products)?.slug) || "star-plaque",
  );
  const product = getProduct(slug, products) ?? products[0];
  const [namesText, setNamesText] = useState("");
  const [line2, setLine2] = useState("Employee of the Month");
  const [line3, setLine3] = useState(String(new Date().getFullYear()));
  const [font, setFont] = useState<FontId>("classic");
  const [previewIdx, setPreviewIdx] = useState(0);
  const names = useMemo(() => parseNames(namesText), [namesText]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">Bulk awards are being updated.</h1>
        <p className="mt-3 text-sm text-ink-soft">
          No awards are available to price right now. Please check the shop again shortly.
        </p>
        <Link to="/shop" className="mt-4 inline-block underline">
          Browse available awards
        </Link>
      </div>
    );
  }

  const longNames = names.filter((name) => name.length > MAX_NAME_LENGTH);
  const tooManyNames = names.length > MAX_BULK_NAMES;
  const activePreviewName = names.length
    ? names[Math.min(previewIdx, names.length - 1)]
    : undefined;
  const engraving = {
    lines: [activePreviewName ?? "", line2, product.lines === 3 ? line3 : ""] as [
      string,
      string,
      string,
    ],
    font,
  };
  const sizeId = product.sized ? "classic" : undefined;
  const canAddNames = names.length > 0 && !tooManyNames && longNames.length === 0;
  const effectiveCount = Math.max(1, names.length);
  const estimate = names.length ? lineTotal(product, names.length, sizeId, []) : undefined;
  const singleUnit = unitPrice(product, 1, sizeId);
  const unit = names.length ? unitPrice(product, names.length, sizeId) : undefined;
  const bulkSavingsPct =
    unit != null && singleUnit > unit ? Math.round(((singleUnit - unit) / singleUnit) * 100) : 0;

  const currentBreak = [...QTY_BREAKS].reverse().find((tier) => effectiveCount >= tier) ?? 1;
  const nextBreak = QTY_BREAKS.find((tier) => tier > effectiveCount);
  const nextBreakUnit = nextBreak ? unitPrice(product, nextBreak, sizeId) : undefined;
  const nextBreakSavingsPct =
    nextBreakUnit != null && singleUnit > nextBreakUnit
      ? Math.round(((singleUnit - nextBreakUnit) / singleUnit) * 100)
      : 0;
  const progressPct = nextBreak ? Math.min(100, Math.round((names.length / nextBreak) * 100)) : 100;

  const fontLabel = font === "modern" ? "Modern" : font === "caps" ? "Capitals" : "Classic";
  const quoteContext = [
    `Award: ${product.name}`,
    `Quantity: ${names.length || "not entered"}`,
    `Shared award line: ${line2.trim() || "not provided"}`,
    ...(product.lines === 3 ? [`Organisation or year: ${line3.trim() || "not provided"}`] : []),
    `Lettering: ${fontLabel}`,
    estimate != null ? `Estimated total before add-ons: ${kes(estimate)}` : "",
    names.length > 0
      ? `Recipient list: ${names.length} names entered; the full list will follow separately via the cart summary.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const addNamesToCart = () => {
    addLine({
      slug: product.slug,
      qty: names.length,
      sizeId,
      engraving: {
        lines: [names[0] ?? "", line2, product.lines === 3 ? line3 : ""],
        font,
      },
      names,
      addons: [],
    });
    toast.success(`${names.length} awards added to your cart.`);
  };

  return (
    <div className="pb-24 lg:pb-12">
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-8 sm:px-6 sm:py-12">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/5 px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Bulk &amp; Ceremony Command · Up to {MAX_BULK_NAMES} winners</span>
              </div>
              <h1 className="mt-3 max-w-3xl font-display text-3xl leading-tight text-[#fff8eb] sm:text-5xl">
                Bulk awards, priced &amp; proofed one name at a time.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
                Set shared wording once, paste your Excel or WhatsApp roster, watch volume breaks
                unlock automatically, or request a formal KRA-ready quote.
              </p>
            </div>
            <nav aria-label="Bulk order sections" className="flex flex-wrap gap-2">
              <a
                href="#bulk-builder"
                className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c79a32] px-4 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
              >
                Build a run <ArrowRight className="size-4" />
              </a>
              <a
                href="#quote-request"
                className="inline-flex min-h-11 items-center rounded-xl border border-white/25 bg-white/6 px-4 text-sm font-medium text-[#fff8eb] hover:border-[#e5bf68]"
              >
                Need a written quote?
              </a>
            </nav>
          </div>
          <ol
            aria-label="Bulk order steps"
            className="mt-6 grid gap-2 border-t border-white/12 pt-5 text-sm sm:grid-cols-3"
          >
            {[
              ["Choose an award silhouette", "step-award"],
              ["Set shared wording & lettering", "step-wording"],
              ["Paste roster & unlock volume break", "step-names"],
            ].map(([step, target], index) => (
              <li key={target}>
                <a
                  href={`#${target}`}
                  className="flex min-h-11 items-center gap-3 text-[#fff8eb]/80 transition-colors hover:text-[#f2d58e]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#e5bf68]/35 bg-white/6 font-mono text-xs tabular-nums text-[#f2d58e]">
                    0{index + 1}
                  </span>
                  {step}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div id="bulk-builder" className="grid scroll-mt-24 gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="grid content-start gap-4 lg:col-span-6">
            <section
              id="step-award"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                  01
                </span>
                <div>
                  <h2 className="font-display text-2xl">Choose an award</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    Volume breaks scale cleanly at 5, 10, 25, and 50+ pieces.
                  </p>
                </div>
              </div>
              <Field label="Award">
                <select
                  value={product.slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink outline-none focus:border-brass"
                >
                  {products.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name} — from {kes(item.prices[0])}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="mt-4 grid grid-cols-5 gap-1.5" aria-label="Volume price breaks">
                {QTY_BREAKS.map((tier) => {
                  const tierUnit = unitPrice(product, tier, sizeId);
                  const active = currentBreak === tier && names.length > 0;
                  return (
                    <div
                      key={tier}
                      className={cn(
                        "rounded-xl border px-2 py-2 text-center transition-colors",
                        active
                          ? "border-ink bg-ink text-cream"
                          : "border-line/80 bg-paper text-ink",
                      )}
                    >
                      <p
                        className={cn(
                          "font-mono text-[10px]",
                          active ? "text-[#f2d58e]" : "text-stone",
                        )}
                      >
                        {tier}+ pcs
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
                        {kes(tierUnit)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section
              id="step-wording"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                  02
                </span>
                <div>
                  <h2 className="font-display text-2xl">Set shared wording</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    These lines and lettering apply to every award in this run.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Shared award line">
                  <TextInput
                    className="rounded-lg"
                    value={line2}
                    maxLength={36}
                    onChange={(e) => setLine2(e.target.value)}
                  />
                </Field>
                {product.lines === 3 ? (
                  <Field label="Organisation or year">
                    <TextInput
                      className="rounded-lg"
                      value={line3}
                      maxLength={36}
                      onChange={(e) => setLine3(e.target.value)}
                    />
                  </Field>
                ) : null}
              </div>
              <div className="mt-5">
                <p className="mb-2 text-sm font-medium text-ink">Lettering style</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Lettering style">
                  {(
                    [
                      ["classic", "Classic"],
                      ["modern", "Modern"],
                      ["caps", "Capitals"],
                    ] as [FontId, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={font === id}
                      onClick={() => setFont(id)}
                      className={cn(
                        "min-h-11 rounded-lg border px-4 text-sm transition-colors",
                        font === id
                          ? "border-ink bg-ink font-medium text-cream"
                          : "border-line bg-cream hover:border-brass",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section
              id="step-names"
              className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-mono text-xs font-semibold tabular-nums text-cream">
                    03
                  </span>
                  <div>
                    <h2 className="font-display text-2xl">Add recipient names</h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      One name per line. Spreadsheet pastes take the first column cleanly.
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 font-mono text-xs tabular-nums",
                    tooManyNames ? "bg-brass/20 text-brass-deep" : "bg-paper text-ink-soft",
                  )}
                >
                  {names.length} / {MAX_BULK_NAMES}
                </span>
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNamesText(SAMPLE_ROSTER);
                    setPreviewIdx(0);
                  }}
                  className="rounded-full border border-line bg-paper px-3 py-1 font-mono text-[11px] font-medium text-brass-deep hover:border-brass"
                >
                  Load 12 sample winners
                </button>
                {namesText ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNamesText("");
                      setPreviewIdx(0);
                    }}
                    className="rounded-full border border-line bg-cream px-3 py-1 font-mono text-[11px] text-stone hover:border-brass hover:text-ink"
                  >
                    Clear roster
                  </button>
                ) : null}
              </div>

              <Field
                label="Recipient list"
                hint={`Each name can be up to ${MAX_NAME_LENGTH} characters.`}
              >
                <TextArea
                  className="min-h-40 rounded-xl text-sm leading-relaxed"
                  rows={6}
                  value={namesText}
                  placeholder={"Amina Hassan\nJames Otieno\nWanjiku Njeri"}
                  onChange={(e) => {
                    setNamesText(e.target.value);
                    setPreviewIdx(0);
                  }}
                />
              </Field>

              {/* Volume break live meter */}
              <div className="mt-4 rounded-xl border border-line bg-paper p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-brass-deep uppercase">
                    <TrendingDown className="size-3.5" aria-hidden="true" />
                    {nextBreak
                      ? `${Math.max(0, nextBreak - names.length)} more ${nextBreak - names.length === 1 ? "name" : "names"} to reach ${nextBreak}+ tier`
                      : "Maximum 50+ volume discount active"}
                  </span>
                  {nextBreak && nextBreakSavingsPct > 0 ? (
                    <span className="font-mono text-[11px] text-stone">
                      unlocks {nextBreakSavingsPct}% off ({kes(nextBreakUnit ?? singleUnit)}/ea)
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-paper-deep">
                  <div
                    className="h-full rounded-full bg-brass transition-[width] duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div aria-live="polite" className="mt-3 grid gap-2">
                {longNames.length > 0 ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-brass/40 bg-paper px-3 py-2 text-sm text-brass-deep"
                  >
                    {longNames.length} name{longNames.length === 1 ? "" : "s"} exceed the{" "}
                    {MAX_NAME_LENGTH}-character limit. Shorten them to continue.
                  </p>
                ) : null}
                {tooManyNames ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-brass/40 bg-paper px-3 py-2 text-sm text-brass-deep"
                  >
                    Runs are limited to {MAX_BULK_NAMES} names here. Request a quote below for a
                    larger list.
                  </p>
                ) : null}
              </div>

              <div className="mt-5 rounded-xl border border-line bg-paper p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-medium tracking-widest text-stone uppercase">
                      Estimated run total
                    </p>
                    <p className="mt-1 font-display text-3xl tabular-nums">
                      {estimate != null ? kes(estimate) : "—"}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {unit != null
                        ? `${kes(unit)} per award × ${names.length} names`
                        : "Paste names or load the 12-winner sample to see volume pricing"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {bulkSavingsPct > 0 ? (
                      <span className="rounded-full bg-brass/20 px-3 py-1 font-mono text-xs font-semibold text-brass-deep">
                        Save {bulkSavingsPct}% vs single price
                      </span>
                    ) : null}
                    <p className="rounded-lg bg-cream px-3 py-2 text-xs text-stone">
                      Before boxes and ribbons
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  className="mt-4 w-full rounded-xl"
                  disabled={!canAddNames}
                  onClick={addNamesToCart}
                >
                  {canAddNames
                    ? `Add ${names.length} ${names.length === 1 ? "award" : "awards"} to cart`
                    : "Add names to continue"}
                </Button>
                <Link
                  to="/cart"
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-brass"
                >
                  Review cart <ArrowRight className="size-4" />
                </Link>
              </div>
            </section>
          </div>

          <aside className="self-start lg:sticky lg:top-24 lg:col-span-6">
            <div className="hero-obsidian-stage overflow-hidden rounded-3xl border border-[#e5bf68]/30 p-4 text-[#fff8eb] shadow-[0_24px_54px_rgb(20_8_10/28%)] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
                    Live roster proof
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-[#fff8eb]">
                    {activePreviewName ? `Recipient: ${activePreviewName}` : "First award preview"}
                  </h2>
                </div>
                <span className="rounded-full border border-[#e5bf68]/35 bg-white/6 px-3 py-1 font-mono text-xs text-[#f2d58e]">
                  {product.lines} lines
                </span>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-white/15">
                <AwardPreview
                  product={product}
                  engraving={engraving}
                  backdrop="obsidian"
                  className="aspect-square w-full sm:aspect-4/5"
                />
              </div>

              {names.length > 1 ? (
                <div className="mt-3 flex items-center justify-between rounded-xl border border-white/15 bg-white/6 px-3 py-1.5 text-sm">
                  <button
                    type="button"
                    onClick={() => setPreviewIdx((i) => (i - 1 + names.length) % names.length)}
                    className="inline-flex min-h-10 items-center gap-1 px-2 text-xs font-medium text-[#f2d58e] hover:underline"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    Prev recipient
                  </button>
                  <span className="font-mono text-xs tabular-nums text-[#fff8eb]/80">
                    {Math.min(previewIdx, names.length - 1) + 1} of {names.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewIdx((i) => (i + 1) % names.length)}
                    className="inline-flex min-h-10 items-center gap-1 px-2 text-xs font-medium text-[#f2d58e] hover:underline"
                  >
                    Next recipient
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#fff8eb]/75">
                  Paste recipient names or load the sample list to step through proofs live.
                </p>
              )}

              <div className="mt-5 border-t border-white/12 pt-4">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-mono text-xs tracking-wider text-[#f2d58e] uppercase">
                    Recipient queue
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[#fff8eb]/75">
                    {names.length} {names.length === 1 ? "name" : "names"}
                  </span>
                </div>
                {names.length > 0 ? (
                  <>
                    <ol className="mt-3 grid gap-1.5 text-sm">
                      {names.slice(0, 6).map((name, index) => (
                        <li key={`${index}-${name}`}>
                          <button
                            type="button"
                            onClick={() => setPreviewIdx(index)}
                            className={cn(
                              "flex w-full min-w-0 items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors",
                              index === previewIdx
                                ? "bg-white/12 text-[#f2d58e]"
                                : "text-[#fff8eb]/85 hover:bg-white/6",
                            )}
                          >
                            <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-[#fff8eb]/55">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <span className="truncate">{name}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                    {names.length > 6 ? (
                      <p className="mt-2 pl-2 font-mono text-xs text-[#fff8eb]/60">
                        + {names.length - 6} more queued in this run
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="mt-2 text-sm text-[#fff8eb]/65">
                    Your names will appear here for one-click proof cycling.
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>

        <section id="starter-packs" className="mt-14 scroll-mt-24 border-t border-line pt-10">
          <div className="flex items-start gap-3">
            <PackageCheck className="mt-1 size-5 shrink-0 text-brass-deep" />
            <div>
              <Eyebrow>Ready-made sets</Eyebrow>
              <h2 className="mt-1 font-display text-3xl">Start with a matched pack</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
                A quick starting point for podiums, school prize-giving, and team recognition. Edit
                individual names in your cart.
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {packs.map((pack) => {
              const total = pack.items.reduce((sum, item) => {
                const piece = getProduct(item.slug, products);
                return piece ? sum + lineTotal(piece, item.qty, "classic", []) : sum;
              }, 0);
              const pieceCount = pack.items.reduce((sum, item) => sum + item.qty, 0);
              return (
                <article
                  key={pack.id}
                  className="spotlight-card rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl">{pack.title}</h3>
                      <p className="mt-1 font-mono text-xs text-stone">
                        {pieceCount} awards · {pack.items.length} designs
                      </p>
                    </div>
                    <p className="shrink-0 font-display text-xl tabular-nums">{kes(total)}</p>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{pack.blurb}</p>
                  <details className="group mt-4 border-t border-line pt-3">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium marker:hidden">
                      See what is in the pack
                      <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
                    </summary>
                    <ul className="grid gap-2 pb-3 text-sm text-ink-soft">
                      {pack.items.map((item) => (
                        <li key={item.slug + item.note}>
                          {item.qty} × {getProduct(item.slug, products)?.name} · {item.note}
                        </li>
                      ))}
                    </ul>
                  </details>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-2 w-full rounded-xl"
                    onClick={() => {
                      for (const item of pack.items) {
                        const piece = getProduct(item.slug, products);
                        if (!piece) continue;
                        addLine({
                          slug: item.slug,
                          qty: item.qty,
                          sizeId: piece.sized ? "classic" : undefined,
                          engraving: { ...blankEngraving(), lines: ["", item.note, ""] },
                          names: [],
                          addons: [],
                        });
                      }
                      toast.success(`${pack.title} added to your cart.`);
                    }}
                  >
                    Add pack to cart
                  </Button>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-14 grid scroll-mt-24 gap-5 border-t border-line pt-10 lg:grid-cols-2">
          <div className="rounded-2xl bg-paper p-5 sm:p-6">
            <Eyebrow>Procurement</Eyebrow>
            <h2 className="mt-2 font-display text-3xl">Details for your finance team</h2>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Company", BRAND.parent],
                ["Awards desk", `${BRAND.name}, ${BRAND.address}`],
                ["Email", BRAND.email],
                ["Phone", BRAND.phoneDisplay],
                ["Sister shop", BRAND.sister],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-medium tracking-wide text-stone uppercase">
                    {label}
                  </dt>
                  <dd className="mt-1 wrap-break-word text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <details className="group mt-5 border-t border-line pt-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium marker:hidden">
                Tender and payment notes
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="pb-2 text-sm leading-relaxed text-ink-soft">
                KRA PIN, VAT treatment, and a numbered tax invoice are confirmed with our accountant
                before they are quoted. Orders from KSh 50,000 take a 50% deposit before engraving.
                Credit terms are not offered on the site.
              </p>
            </details>
            <Link
              to="/about"
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-brass"
            >
              More about the awards desk <ArrowRight className="size-4" />
            </Link>
          </div>

          <details
            id="quote-request"
            className="group scroll-mt-24 rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border) sm:p-6"
          >
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 marker:hidden">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-paper">
                  <FileText className="size-5 text-brass-deep" />
                </span>
                <div>
                  <Eyebrow>Prefer a written quote?</Eyebrow>
                  <h2 className="mt-1 font-display text-2xl">Ask us to price your order</h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
                    Your current award, wording, and estimate will be included. The full name list
                    can be shared from your cart.
                  </p>
                </div>
              </div>
              <ChevronDown className="mt-2 size-5 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-5 border-t border-line pt-5">
              <QuoteForm context={quoteContext} />
            </div>
          </details>
        </section>
      </div>

      <div className="sticky-bar-glass fixed inset-x-0 bottom-0 z-40 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-stone">
              {names.length > 0 ? `${names.length} recipients` : "Paste names in Step 03"}
            </p>
            <p className="truncate font-display text-xl tabular-nums">
              {estimate != null ? kes(estimate) : `From ${kes(singleUnit)} each`}
            </p>
          </div>
          {canAddNames ? (
            <Button
              type="button"
              onClick={addNamesToCart}
              className="min-h-12 shrink-0 rounded-xl px-4"
            >
              Add {names.length} to cart
            </Button>
          ) : (
            <a
              href="#step-names"
              className="inline-flex min-h-12 shrink-0 items-center rounded-xl bg-ink px-4 text-sm font-medium text-cream"
            >
              Add names
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
