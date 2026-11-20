import type { Engraving } from "@/lib/store";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function AwardPreview({
  product,
  engraving,
  name,
  className,
}: {
  product: Product;
  engraving: Engraving;
  name?: string;
  className?: string;
}) {
  const lines = [...engraving.lines] as [string, string, string];
  if (name) lines[0] = name;
  const visible = lines.filter((line) => line.trim().length > 0);
  const font =
    engraving.font === "modern"
      ? "font-sans tracking-wide"
      : engraving.font === "caps"
        ? "font-sans tracking-widest uppercase"
        : "font-display";

  return (
    <div className={cn("relative bg-paper-deep", className)}>
      <img
        src={product.image}
        alt={product.name}
        className="h-full w-full object-contain"
      />
      <div
        className={cn(
          "pointer-events-none absolute flex flex-col items-center justify-center px-1 text-center",
          product.plate.ink === "paper" ? "engrave-paper" : "engrave-ink",
          font,
        )}
        style={{
          top: product.plate.top,
          left: product.plate.left,
          width: product.plate.width,
          height: product.plate.height ?? "26%",
        }}
      >
        {engraving.logo ? (
          <img src={engraving.logo} alt="" className="mb-1 max-h-8 w-auto object-contain" />
        ) : null}
        {visible.map((line, index) => (
          <p key={`${index}-${line}`} className="engrave-line w-full break-words">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
