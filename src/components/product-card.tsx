import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { unitPrice, type Product } from "@/lib/catalog";
import { blankEngraving, useShop } from "@/lib/store";
import { kes } from "@/lib/utils";

export function ProductCard({ product }: { product: Product }) {
  const addLine = useShop((s) => s.addLine);
  const navigate = useNavigate();

  return (
    <article className="group/card flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-cream shadow-[var(--shadow-border)] transition-[box-shadow,transform] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-border-hover)]">
      <Link
        to="/shop/$slug"
        params={{ slug: product.slug }}
        className="group block"
      >
        <div className="relative aspect-square overflow-hidden bg-paper-deep">
          <div className="absolute inset-2.5 overflow-hidden rounded-xl border border-white/50 bg-cream/70 shadow-[0_8px_24px_rgb(62_7_25/10%)] backdrop-blur-sm sm:inset-3 sm:rounded-2xl">
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-contain p-2.5 transition-transform duration-300 group-hover:scale-[1.025] sm:p-3"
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
        <div className="grid min-h-24 content-start gap-2 px-4 pt-3 pb-2">
          <h3 className="font-display text-base leading-tight text-ink sm:text-lg">{product.name}</h3>
          <p className="text-sm font-medium tabular-nums text-ink">{kes(unitPrice(product, 1))}</p>
        </div>
      </Link>
      <div className="mt-auto grid grid-cols-1 gap-2 border-t border-line/70 p-2.5 sm:grid-cols-2">
        <Link
          to="/shop/$slug"
          params={{ slug: product.slug }}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-2 text-xs font-medium text-ink sm:text-sm"
        >
          View details
        </Link>
        <button
          type="button"
          onClick={() => {
            addLine({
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
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-ink px-2 text-xs font-medium text-cream sm:text-sm"
        >
          <ShoppingBag className="hidden size-4 sm:block" />
          Add to cart
        </button>
      </div>
    </article>
  );
}
