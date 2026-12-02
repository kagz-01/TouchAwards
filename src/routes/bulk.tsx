import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, FileText, PackageCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AwardPreview } from "@/components/preview";
import { QuoteForm } from "@/components/quote-form";
import { Button, Eyebrow, Field, TextArea, TextInput } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { getProduct, lineTotal, unitPrice, type FontId } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { blankEngraving, useShop } from "@/lib/store";
import { canonicalUrl } from "@/lib/seo";
import { kes } from "@/lib/utils";

export const Route = createFileRoute("/bulk")({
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

function parseNames(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/\t|,/)[0]?.trim() ?? "")
    .filter(Boolean);
}

function BulkPage() {
  const { products, packs } = useCatalog();
  const addLine = useShop((s) => s.addLine);
  const [slug, setSlug] = useState("star-plaque");
  const product = getProduct(slug, products) ?? products[0];
  const [namesText, setNamesText] = useState("");
  const [line2, setLine2] = useState("Employee of the Month");
  const [line3, setLine3] = useState(String(new Date().getFullYear()));
  const [font, setFont] = useState<FontId>("classic");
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
  const engraving = {
    lines: [names[0] ?? "", line2, product.lines === 3 ? line3 : ""] as [string, string, string],
    font,
  };
  const sizeId = product.sized ? "classic" : undefined;
  const canAddNames = names.length > 0 && !tooManyNames && longNames.length === 0;
  const estimate = names.length ? lineTotal(product, names.length, sizeId, []) : undefined;
  const singleUnit = unitPrice(product, 1, sizeId);
  const unit = names.length ? unitPrice(product, names.length, sizeId) : undefined;
  const bulkSavingsPct =
    unit != null && singleUnit > unit ? Math.round(((singleUnit - unit) / singleUnit) * 100) : 0;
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
      engraving,
      names,
      addons: [],
    });
    toast.success(`${names.length} awards added to your cart.`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="border-b border-line pb-7 sm:pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>Bulk trophies & awards</Eyebrow>
            <h1 className="mt-2 max-w-3xl font-display text-4xl leading-tight sm:text-5xl">
              Bulk awards, handled one name at a time.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft">
              Set up awards for your team, school or organisation. Choose a piece, add shared
              wording and paste recipient names to see an estimate. Need formal pricing? Request a
              written quote.
            </p>
          </div>
          <nav aria-label="Bulk order sections" className="flex flex-wrap gap-2">
            <a
              href="#bulk-builder"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-cream transition-colors hover:bg-ink-soft"
            >
              Build a run <ArrowRight className="size-4" />
            </a>
            <a
              href="#quote-request"
              className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-sm font-medium transition-colors hover:border-brass"
            >
              Need a quote?
            </a>
          </nav>
        </div>
        <ol
          aria-label="Bulk order steps"
          className="mt-7 grid gap-2 border-t border-line pt-5 text-sm sm:grid-cols-3"
        >
          {[
            ["Choose an award", "step-award"],
            ["Set the shared wording", "step-wording"],
            ["Add recipient names", "step-names"],
          ].map(([step, target], index) => (
            <li key={target}>
              <a
                href={`#${target}`}
                className="flex min-h-11 items-center gap-3 text-ink-soft transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-brass"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-cream text-xs tabular-nums text-ink">
                  0{index + 1}
                </span>
                {step}
              </a>
            </li>
          ))}
        </ol>
      </header>

      <div id="bulk-builder" className="mt-7 grid scroll-mt-24 gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="grid content-start gap-4">
          <section
            id="step-award"
            className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 sm:p-5"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper text-sm font-medium tabular-nums">
                01
              </span>
              <div>
                <h2 className="font-display text-2xl">Choose an award</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Volume pricing updates from the number of names.
                </p>
              </div>
            </div>
            <Field label="Award">
              <select
                value={product.slug}
                onChange={(e) => setSlug(e.target.value)}
                className="min-h-12 w-full rounded-lg border border-line bg-cream px-3 text-base text-ink outline-none focus:border-brass"
              >
                {products.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name} — from {kes(item.prices[0])}
                  </option>
                ))}
              </select>
            </Field>
          </section>

          <section
            id="step-wording"
            className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 sm:p-5"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper text-sm font-medium tabular-nums">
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
                    className={
                      font === id
                        ? "min-h-11 rounded-lg border border-ink bg-ink px-4 text-sm font-medium text-cream"
                        : "min-h-11 rounded-lg border border-line bg-cream px-4 text-sm transition-colors hover:border-brass"
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section
            id="step-names"
            className="scroll-mt-24 rounded-2xl border border-line bg-cream p-4 sm:p-5"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper text-sm font-medium tabular-nums">
                  03
                </span>
                <div>
                  <h2 className="font-display text-2xl">Add recipient names</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    One name per line. Spreadsheet pastes use the first column.
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs tabular-nums ${
                  tooManyNames ? "bg-brass/20 text-brass-deep" : "bg-paper text-ink-soft"
                }`}
              >
                {names.length} / {MAX_BULK_NAMES}
              </span>
            </div>
            <Field
              label="Recipient list"
              hint={`Each name can be up to ${MAX_NAME_LENGTH} characters.`}
            >
              <TextArea
                className="min-h-40 rounded-lg text-sm leading-relaxed"
                rows={6}
                value={namesText}
                placeholder={"Amina Hassan\nJames Otieno\nWanjiku Njeri"}
                onChange={(e) => setNamesText(e.target.value)}
              />
            </Field>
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
                  <p className="text-xs font-medium tracking-widest text-stone uppercase">
                    Estimated run total
                  </p>
                  <p className="mt-1 font-display text-3xl tabular-nums">
                    {estimate != null ? kes(estimate) : "—"}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {unit != null
                      ? `${kes(unit)} per award × ${names.length} names`
                      : "Paste names to see your volume price"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {bulkSavingsPct > 0 ? (
                    <span className="rounded-full bg-brass/20 px-3 py-1 text-xs font-semibold text-brass-deep">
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
                className="mt-4 w-full rounded-lg"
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

        <aside className="self-start lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-cream p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <Eyebrow>Live proof</Eyebrow>
                <h2 className="mt-1 font-display text-2xl">First award preview</h2>
              </div>
              <span className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-ink-soft">
                {product.lines} lines
              </span>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-line bg-paper-deep">
              <AwardPreview
                product={product}
                engraving={engraving}
                className="aspect-square w-full sm:aspect-4/5"
              />
            </div>
            <p className="mt-3 text-sm text-ink-soft">
              {names[0]
                ? `Showing ${names[0]}. Every recipient shares the same wording and lettering.`
                : "Paste a name to see the proof update."}
            </p>
            <div className="mt-5 border-t border-line pt-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-medium">Recipient list</h3>
                <span className="text-xs tabular-nums text-stone">
                  {names.length} {names.length === 1 ? "name" : "names"}
                </span>
              </div>
              {names.length > 0 ? (
                <>
                  <ol className="mt-3 grid gap-1.5 text-sm">
                    {names.slice(0, 5).map((name, index) => (
                      <li key={`${index}-${name}`} className="flex min-w-0 items-center gap-3">
                        <span className="w-6 shrink-0 text-xs tabular-nums text-stone">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate">{name}</span>
                      </li>
                    ))}
                  </ol>
                  {names.length > 5 ? (
                    <p className="mt-2 pl-9 text-xs text-stone">
                      And {names.length - 5} more in this run
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="mt-2 text-sm text-stone">
                  Your names will appear here as a quick check.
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
              A quick starting point for podiums, school prize-giving, and team recognition. You can
              edit names and wording in the cart.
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
              <article key={pack.id} className="rounded-2xl border border-line bg-cream p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl">{pack.title}</h3>
                    <p className="mt-1 text-xs text-stone">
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
                  className="mt-2 w-full rounded-lg"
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
                <dt className="text-xs font-medium tracking-wide text-stone uppercase">{label}</dt>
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
          className="group scroll-mt-24 rounded-2xl border border-line bg-cream p-5 sm:p-6"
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
                  Your current award, wording, and estimate will be included. The full name list can
                  be shared from your cart.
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

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/8%)] backdrop-blur lg:hidden">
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
            <Button type="button" onClick={addNamesToCart} className="min-h-12 shrink-0 rounded-xl px-4">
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
