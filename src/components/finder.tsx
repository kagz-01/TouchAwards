import { useNavigate } from "@tanstack/react-router";
import * as Select from "@radix-ui/react-select";
import { ArrowRight, CalendarCheck2, Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { BUDGETS, QTY_BANDS, filterProducts } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { useShop } from "@/lib/store";
import { readyDate } from "@/lib/utils";
import { Button } from "@/components/ui";

type FinderOption = {
  value: string;
  label: string;
  count: number;
};

function FinderSelect({
  id,
  label,
  value,
  options,
  onValueChange,
}: {
  id: string;
  label: string;
  value: string;
  options: FinderOption[];
  onValueChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0">
      <span
        id={`${id}-label`}
        className="mb-2 block text-[0.68rem] font-semibold tracking-[0.16em] text-stone uppercase"
      >
        {label}
      </span>
      <Select.Root value={value} onValueChange={onValueChange}>
        <Select.Trigger
          aria-labelledby={`${id}-label`}
          className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-line bg-paper/90 px-3.5 text-left text-sm font-medium text-ink shadow-sm transition-[border-color,box-shadow,background-color] hover:border-brass focus-visible:border-brass focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass/40 data-[state=open]:border-brass data-[state=open]:shadow-[0_0_0_3px_rgb(199_154_50/12%)] sm:min-h-14 sm:px-4"
        >
          <Select.Value>{options.find((option) => option.value === value)?.label}</Select.Value>
          <Select.Icon>
            <ChevronDown className="size-4 shrink-0 text-brass transition-transform group-data-[state=open]:rotate-180" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={7}
            style={{ width: "var(--radix-select-trigger-width)" }}
            className="z-[100] max-h-[var(--radix-select-content-available-height)] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-cream p-1.5 text-ink shadow-[0_16px_40px_rgb(20_8_10/24%),0_2px_8px_rgb(20_8_10/12%)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            <Select.Viewport className="max-h-[min(20rem,var(--radix-select-content-available-height))] overflow-y-auto">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="relative flex min-h-11 cursor-default select-none items-center justify-between gap-3 rounded-lg py-2 pr-3 pl-9 text-sm outline-none transition-colors data-[highlighted]:bg-paper-deep data-[highlighted]:text-ink data-[state=checked]:font-semibold"
                >
                  <Select.ItemIndicator className="absolute left-3 inline-flex text-brass-deep">
                    <Check className="size-4" aria-hidden="true" />
                  </Select.ItemIndicator>
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <span className="shrink-0 text-xs font-normal tabular-nums text-stone">
                    {option.count === 0
                      ? "No matches"
                      : `${option.count} ${option.count === 1 ? "award" : "awards"}`}
                  </span>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

export function Finder() {
  const { products, occasions } = useCatalog();
  const navigate = useNavigate();
  const draft = useShop((s) => s.draft);
  const setDraft = useShop((s) => s.setDraft);
  const [occasion, setOccasion] = useState<string>(occasions[0]?.id ?? "");
  const [qty, setQty] = useState<string>(QTY_BANDS[0].id);
  const [budget, setBudget] = useState<string>("any");
  const [readyOnly, setReadyOnly] = useState(false);
  const selectedBudget = budget === "any" ? undefined : budget;
  const query = { occasion, qty, budget: selectedBudget, ready: readyOnly ? "1" : undefined };
  const matches = filterProducts(query, products);
  const matchCount = matches.length;
  const event = draft.eventDate ? new Date(`${draft.eventDate}T12:00:00`) : null;
  const onTimeCount = event
    ? matches.filter((product) => readyDate(product.lead, draft.place) <= event).length
    : matchCount;

  const occasionOptions = occasions.map((item) => ({
    value: item.id,
    label: item.short,
    count: filterProducts({ ...query, occasion: item.id }, products).length,
  }));
  const quantityOptions = QTY_BANDS.map((item) => ({
    value: item.id,
    label: item.label,
    count: filterProducts({ ...query, qty: item.id }, products).length,
  }));
  const budgetOptions = [
    { value: "any", label: "Any budget" },
    ...BUDGETS.map((item) => ({ value: item.id, label: item.label })),
  ].map((item) => ({
    ...item,
    count: filterProducts(
      {
        occasion,
        qty,
        ready: readyOnly ? "1" : undefined,
        budget: item.value === "any" ? undefined : item.value,
      },
      products,
    ).length,
  }));

  return (
    <form
      className="crystal-glass grid gap-3 rounded-2xl border p-3 sm:gap-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        void navigate({
          to: "/shop",
          search: {
            occasion,
            qty,
            budget: selectedBudget,
            ...(readyOnly ? { ready: "1" } : {}),
            ...(event && onTimeCount > 0 ? { sort: "fast" } : {}),
          },
        });
      }}
    >
      <div className="grid gap-3 sm:gap-4 md:grid-cols-[1.05fr_1.15fr_1.15fr_1fr_auto] md:items-end">
        <FinderSelect
          id="finder-occasion"
          label="Occasion"
          value={occasion}
          options={occasionOptions}
          onValueChange={setOccasion}
        />
        <FinderSelect
          id="finder-quantity"
          label="Quantity"
          value={qty}
          options={quantityOptions}
          onValueChange={setQty}
        />
        <FinderSelect
          id="finder-budget"
          label="Budget each"
          value={budget}
          options={budgetOptions}
          onValueChange={setBudget}
        />
        <div className="min-w-0">
          <label
            htmlFor="finder-event-date"
            className="mb-2 block text-[0.68rem] font-semibold tracking-[0.16em] text-stone uppercase"
          >
            Event date (optional)
          </label>
          <input
            id="finder-event-date"
            type="date"
            value={draft.eventDate}
            onChange={(e) => setDraft({ eventDate: e.target.value })}
            className="min-h-12 w-full rounded-xl border border-line bg-paper/90 px-3.5 text-sm font-medium text-ink shadow-sm transition-colors hover:border-brass focus:border-brass focus:outline-none focus:ring-2 focus:ring-brass/40 sm:min-h-14"
          />
        </div>
        <div className="grid gap-2 md:min-w-44">
          <span
            aria-live="polite"
            className="min-h-4 text-xs tabular-nums text-ink-soft md:text-right"
          >
            {matchCount === 0
              ? "No awards match yet"
              : event
                ? `${onTimeCount} of ${matchCount} can make your date`
                : `${matchCount} ${matchCount === 1 ? "award" : "awards"} match`}
          </span>
          <Button
            type="submit"
            disabled={matchCount === 0}
            className="brass-sheen w-full gap-2 rounded-xl px-5 shadow-sm transition-[transform,box-shadow] hover:shadow-md active:translate-y-px"
          >
            {matchCount === 0 ? "Adjust filters" : `See ${matchCount} awards`}
            {matchCount > 0 ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 text-xs">
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-ink-soft">
          <input
            type="checkbox"
            checked={readyOnly}
            onChange={(e) => setReadyOnly(e.target.checked)}
            className="size-4 accent-[var(--color-brass)]"
          />
          <span>Show stocked blanks only (fastest turnaround after proof)</span>
        </label>
        {event ? (
          <span className="inline-flex items-center gap-1.5 text-brass-deep">
            <CalendarCheck2 className="size-3.5" aria-hidden="true" />
            {onTimeCount > 0
              ? `${onTimeCount} matching ${onTimeCount === 1 ? "piece fits" : "pieces fit"} ${draft.eventDate} in Nairobi.`
              : "Tight timeline — tick stocked blanks or contact us on WhatsApp first."}
          </span>
        ) : (
          <span className="text-stone">Nothing is engraved until you approve a proof.</span>
        )}
      </div>
    </form>
  );
}
