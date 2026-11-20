import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { materialLabel, unitPrice, type Product } from "@/lib/catalog";
import { useShop } from "@/lib/store";
import { cn, kes } from "@/lib/utils";

export function ProductCard({ product }: { product: Product }) {
  const compare = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const on = compare.includes(product.slug);
  const full = compare.length >= 3 && !on;

  return (
    <article className="flex flex-col">
      <Link
        to="/shop/$slug"
        params={{ slug: product.slug }}
        className="group block bg-cream"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-paper-deep">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {product.ready ? (
            <span className="absolute top-3 left-3 bg-ink px-2 py-1 text-xs text-cream">
              Stocked blank
            </span>
          ) : null}
          {product.kenyan ? (
            <span className="absolute top-3 right-3 bg-cream px-2 py-1 text-xs text-brass-deep">
              Kenyan
            </span>
          ) : null}
        </div>
        <div className="space-y-1 px-1 pt-3">
          <p className="text-xs tracking-wide text-stone uppercase">
            {materialLabel(product.material)}
            {product.ready ? " · next working day" : ` · ${product.lead} days`}
          </p>
          <h3 className="font-display text-xl leading-tight text-ink">{product.name}</h3>
          <p className="text-sm text-ink-soft">{product.ideal}</p>
          <p className="pt-1 text-sm tabular-nums text-ink">from {kes(unitPrice(product, 1))}</p>
        </div>
      </Link>
      <div className="mt-3 flex items-center gap-3 px-1">
        <Link
          to="/shop/$slug"
          params={{ slug: product.slug }}
          hash="engrave"
          className="text-sm text-brass-deep underline decoration-brass/40 underline-offset-4"
        >
          Engrave this
        </Link>
        <button
          type="button"
          disabled={full}
          onClick={() => toggle(product.slug)}
          className={cn(
            "ml-auto inline-flex min-h-11 items-center gap-1.5 text-xs text-stone disabled:opacity-40",
            on && "text-ink",
          )}
        >
          <span
            className={cn(
              "grid size-4 place-items-center border",
              on ? "border-ink bg-ink text-cream" : "border-line",
            )}
          >
            {on ? <Check className="size-3" /> : null}
          </span>
          Compare
        </button>
      </div>
    </article>
  );
}
