import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { unitPrice, type Product } from "@/lib/catalog";
import { blankEngraving, useShop } from "@/lib/store";
import { kes } from "@/lib/utils";

export function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();

  return (
    <article className="image-card product-card flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-(--shadow-border)">
      <Link to="/shop/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-square overflow-hidden bg-paper-deep">
          <div className="absolute inset-2.5 overflow-hidden rounded-xl border border-white/50 bg-cream/70 shadow-[0_8px_24px_rgb(62_7_25/10%)] backdrop-blur-sm sm:inset-3 sm:rounded-2xl">
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="image-card__image h-full w-full object-contain p-2.5 sm:p-3"
            />
          </div>
          {product.ready ? (
            <span className="absolute top-3 left-3 rounded-full bg-ink px-2.5 py-1 text-xs text-cream">
              Stocked blank
            </span>
          ) : null}
          {product.kenyan ? (
            <span className="absolute top-3 right-3 rounded-full border border-line bg-cream px-2.5 py-1 text-xs text-brass-deep">
              Kenyan
            </span>
          ) : null}
        </div>
        <div className="grid min-h-20 content-start gap-1.5 px-3 pt-2.5 pb-2 sm:min-h-24 sm:gap-2 sm:px-4 sm:pt-3">
          <h3 className="font-display text-sm leading-tight text-ink sm:text-lg">{product.name}</h3>
          <p className="text-sm font-medium tabular-nums text-ink">{kes(unitPrice(product, 1))}</p>
        </div>
      </Link>
      <div className="mt-auto grid grid-cols-2 gap-1.5 border-t border-line/70 p-2 sm:gap-2 sm:p-2.5">
        <Link
          to="/shop/$slug"
          params={{ slug: product.slug }}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-1.5 text-center text-xs font-medium leading-tight text-ink sm:px-2 sm:text-sm"
        >
          View details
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
            toast.success(`${product.name} added to cart`, {
              action: {
                label: "View cart",
                onClick: () => void navigate({ to: "/cart" }),
              },
            });
          }}
          className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-ink px-1.5 text-center text-xs font-medium leading-tight text-cream sm:gap-1.5 sm:px-2 sm:text-sm"
        >
          <ShoppingBag className="hidden size-4 sm:block" />
          Add to cart
        </button>
      </div>
    </article>
  );
}
