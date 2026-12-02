import type { Engraving } from "@/lib/store";
import type { Product } from "@/lib/catalog";
import { getBrandingMethod } from "@/lib/branding";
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
  const logoScale = Math.min(1.35, Math.max(0.65, engraving.logoScale ?? 1));
  const treatment = getBrandingMethod(product, engraving.brandingMethod)?.treatment;
  const logoTreatmentClass =
    treatment === "frosted"
      ? "grayscale opacity-75"
      : treatment === "burned"
        ? "grayscale sepia opacity-80 mix-blend-multiply contrast-125"
        : treatment === "marked"
          ? "grayscale opacity-80 mix-blend-multiply contrast-125"
          : "opacity-95";

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-paper-deep shadow-[inset_0_1px_0_rgb(255_255_255_/_38%)]",
        className,
      )}
    >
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
          <img
            src={engraving.logo}
            alt=""
            className={cn(
              "mb-1 max-h-8 max-w-full w-auto object-contain",
              logoTreatmentClass,
            )}
            style={{ transform: `scale(${logoScale})` }}
          />
        ) : null}
        {visible.map((line, index) => (
          <p key={`${index}-${line}`} className="engrave-line w-full wrap-break-word">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
