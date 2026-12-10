import { Link } from "@tanstack/react-router";
import { Check, Pencil, Plus } from "lucide-react";
import { unitPrice, type Product } from "@/lib/catalog";
import { cn, kes } from "@/lib/utils";

export function ProductCard({
  product,
  bulkSelected = false,
  onBulkSelect,
}: {
  product: Product;
  bulkSelected?: boolean;
  onBulkSelect?: (product: Product) => void;
}) {
  const singlePrice = unitPrice(product, 1, product.sized ? "classic" : undefined);
  const hoverImage = product.gallery.find((src) => src && src !== product.image);

  const cardInner = (
    <>
      <div className="relative aspect-square w-full overflow-hidden bg-[#f7f3ec]">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="relative z-0 h-full w-full object-contain p-2.5 text-transparent transition-all duration-500 group-hover:scale-[1.03] sm:p-3"
        />
        {hoverImage ? (
          <img
            src={hoverImage}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 z-0 h-full w-full bg-white object-contain p-2.5 opacity-0 transition-all duration-500 group-hover:scale-[1.03] group-hover:opacity-100 sm:p-3"
          />
        ) : null}

        {bulkSelected ? (
          <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#712125] px-2.5 py-1 text-[11px] font-semibold text-[#fffdf8] shadow-sm">
            <Check className="size-3" aria-hidden="true" />
            Selected
          </span>
        ) : null}

        {product.ready ? (
          <span className="absolute top-3 left-3 z-10 rounded-lg bg-[#c79a32] px-2.5 py-1 text-[11px] font-semibold text-[#230c0f] shadow-xs">
            Stocked blank
          </span>
        ) : product.kenyan ? (
          <span className="absolute top-3 left-3 z-10 rounded-lg bg-[#1b0d0f]/90 px-2.5 py-1 text-[11px] font-semibold text-[#f2d58e] shadow-xs">
            Kenyan
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between border-t border-line/40 p-3.5 text-left sm:p-4">
        <h3 className="line-clamp-2 font-display text-[15px] leading-snug font-medium text-ink transition-colors group-hover:text-brass-deep sm:text-base">
          {product.name}
        </h3>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-base font-bold tracking-tight text-brass-deep tabular-nums sm:text-[17px]">
              {kes(singlePrice)}
            </p>
            <span className="surface-soft mt-1.5 inline-flex items-center gap-1 rounded-md border border-line/70 px-2 py-0.5 text-[11px] font-medium text-ink-soft">
              <Pencil className="size-2.5" aria-hidden="true" />
              Custom
            </span>
          </div>

          <span
            aria-hidden="true"
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-300 sm:size-10",
              bulkSelected
                ? "border-ink bg-ink text-cream"
                : "surface-soft border-line/80 text-ink group-hover:scale-105 group-hover:border-ink group-hover:bg-ink group-hover:text-cream",
            )}
          >
            {bulkSelected ? <Check className="size-4" /> : <Plus className="size-4" />}
          </span>
        </div>
      </div>
    </>
  );

  const cardClassName = cn(
    "surface-card group flex flex-col overflow-hidden rounded-2xl border no-underline shadow-[0_2px_10px_rgb(27_13_15/4%)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgb(27_13_15/9%)]",
    bulkSelected ? "border-ink ring-2 ring-ink/30" : "border-line/65 hover:border-brass/65",
  );

  if (onBulkSelect) {
    return (
      <button
        type="button"
        onClick={() => onBulkSelect(product)}
        aria-pressed={bulkSelected}
        className={cardClassName}
      >
        {cardInner}
      </button>
    );
  }

  return (
    <Link to="/shop/$slug" params={{ slug: product.slug }} className={cardClassName}>
      {cardInner}
    </Link>
  );
}
