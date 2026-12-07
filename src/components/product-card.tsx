import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Scale, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { unitPrice, type Product } from "@/lib/catalog";
import { usePointerGlowRef } from "@/lib/motion";
import { blankEngraving, useShop, useShopReady } from "@/lib/store";
import { cn, kes } from "@/lib/utils";

export function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const cardRef = usePointerGlowRef<HTMLElement>();
  const ready = useShopReady();
  const compare = useShop((s) => s.compare);
  const toggleCompare = useShop((s) => s.toggleCompare);
  const isCompared = ready && compare.includes(product.slug);
  const singlePrice = unitPrice(product, 1);
  const bulkPrice = unitPrice(product, 25);
  const hasBulkBreak = bulkPrice < singlePrice;

  function onToggleCompare() {
    if (!isCompared && compare.length >= 3) {
      toast.info("You can compare up to 3 awards at once. Remove one from the compare bar first.");
      return;
    }
    toggleCompare(product.slug);
  }

  return (
    <article
      ref={cardRef}
      className="image-card spotlight-card product-card flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-(--shadow-border)"
    >
      <div className="relative aspect-square overflow-hidden bg-paper-deep">
        <Link to="/shop/$slug" params={{ slug: product.slug }} className="block h-full w-full">
          <div className="absolute inset-2.5 overflow-hidden rounded-xl border border-white/50 bg-cream/70 shadow-[0_8px_24px_rgb(62_7_25/10%)] backdrop-blur-sm sm:inset-3 sm:rounded-2xl">
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="image-card__image h-full w-full object-contain p-2.5 sm:p-3"
            />
          </div>
        </Link>
        {product.ready ? (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-cream sm:text-xs">
            Stocked blank
          </span>
        ) : null}
        {product.kenyan ? (
          <span className="pointer-events-none absolute top-3 right-3 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] font-medium text-brass-deep sm:text-xs">
            Kenyan
          </span>
        ) : null}
        <button
          type="button"
          onClick={onToggleCompare}
          aria-pressed={isCompared}
          aria-label={
            isCompared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`
          }
          className={cn(
            "absolute right-3 bottom-3 inline-flex min-h-9 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium shadow-xs backdrop-blur-sm transition-colors",
            isCompared
              ? "border-ink bg-ink text-cream"
              : "border-line bg-cream/95 text-ink hover:border-brass",
          )}
        >
          {isCompared ? (
            <Check className="size-3" aria-hidden="true" />
          ) : (
            <Scale className="size-3" aria-hidden="true" />
          )}
          <span>{isCompared ? "Comparing" : "Compare"}</span>
        </button>
      </div>
      <Link
        to="/shop/$slug"
        params={{ slug: product.slug }}
        className="grid min-h-22 content-start gap-1 px-3 pt-2.5 pb-2 sm:min-h-26 sm:gap-1.5 sm:px-4 sm:pt-3"
      >
        <h3 className="line-clamp-2 font-display text-sm leading-tight text-ink sm:text-lg">
          {product.name}
        </h3>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <p className="text-sm font-semibold tabular-nums text-ink">{kes(singlePrice)}</p>
          <p className="font-mono text-[11px] text-stone tabular-nums">
            {product.lead}d after proof
          </p>
        </div>
        {hasBulkBreak ? (
          <p className="font-mono text-[11px] text-brass-deep tabular-nums">
            25+ · {kes(bulkPrice)} ea
          </p>
        ) : null}
      </Link>
      <div className="mt-auto grid grid-cols-2 gap-1.5 border-t border-line/70 p-2 sm:gap-2 sm:p-2.5">
        <Link
          to="/shop/$slug"
          params={{ slug: product.slug }}
          hash="engrave"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-1.5 text-center text-xs font-medium leading-tight text-ink transition-colors hover:border-brass sm:px-2 sm:text-sm"
        >
          Personalise
        </Link>
        <button
          type="button"
          onClick={() => {
            useShop.getState().addLine({
              slug: product.slug,
              qty: 1,
              sizeId: product.sized ? "classic" : undefined,
              engraving: blankEngraving(),
              names: [],
              addons: [],
            });
            toast.success(`${product.name} added — add wording in cart before proof.`, {
              action: {
                label: "View cart",
                onClick: () => void navigate({ to: "/cart" }),
              },
            });
          }}
          className="brass-sheen inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-ink px-1.5 text-center text-xs font-medium leading-tight text-cream transition-colors hover:bg-ink-soft sm:gap-1.5 sm:px-2 sm:text-sm"
        >
          <ShoppingBag className="hidden size-4 sm:block" />
          Add to cart
        </button>
      </div>
    </article>
  );
}
