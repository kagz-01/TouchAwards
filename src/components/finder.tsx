import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { BUDGETS, OCCASIONS, QTY_BANDS } from "@/lib/catalog";
import { Button } from "@/components/ui";

export function Finder() {
  const navigate = useNavigate();
  const [occasion, setOccasion] = useState<string>(OCCASIONS[0].id);
  const [qty, setQty] = useState<string>(QTY_BANDS[0].id);
  const [budget, setBudget] = useState<string>(BUDGETS[2].id);

  return (
    <form
      className="grid gap-4 rounded-2xl border border-line/70 bg-cream p-4 shadow-[var(--shadow-border)] sm:p-6 md:grid-cols-4 md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({ to: "/shop", search: { occasion, qty, budget } });
      }}
    >
      <label className="block">
        <span className="mb-1.5 block text-xs tracking-widest text-stone uppercase">Occasion</span>
        <select
          value={occasion}
          onChange={(e) => setOccasion(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-line bg-cream px-3 text-ink"
        >
          {OCCASIONS.map((item) => (
            <option key={item.id} value={item.id}>{item.short}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs tracking-widest text-stone uppercase">How many</span>
        <select
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-line bg-cream px-3 text-ink"
        >
          {QTY_BANDS.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs tracking-widest text-stone uppercase">Budget each</span>
        <select
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-line bg-cream px-3 text-ink"
        >
          {BUDGETS.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
      </label>
      <Button type="submit" className="w-full">See awards</Button>
    </form>
  );
}
