import type { CSSProperties } from "react";
import type { Engraving } from "@/lib/store";
import type { Product } from "@/lib/catalog";
import { getBrandingMethod } from "@/lib/branding";
import { cn } from "@/lib/utils";

export function AwardPreview({
  product,
  engraving,
  name,
  className,
  showGuide = false,
  backdrop = "parchment",
  zoomMode = "stage",
}: {
  product: Product;
  engraving: Engraving;
  name?: string;
  className?: string;
  showGuide?: boolean;
  backdrop?: "parchment" | "obsidian";
  zoomMode?: "stage" | "plate";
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

  const plateCenterX = parseFloat(product.plate.left) + parseFloat(product.plate.width) * 0.5;
  const plateCenterY =
    parseFloat(product.plate.top) + parseFloat(product.plate.height ?? "26%") * 0.5;
  const zoomStyle: CSSProperties | undefined =
    zoomMode === "plate"
      ? {
          transform: "scale(1.42)",
          transformOrigin: `${Number.isFinite(plateCenterX) ? plateCenterX : 50}% ${Number.isFinite(plateCenterY) ? plateCenterY : 55}%`,
        }
      : undefined;

  if (engraving.customPreviewUrl && !showGuide && zoomMode === "stage") {
    return (
      <div
        className={cn(
          "relative overflow-hidden transition-colors duration-300",
          backdrop === "obsidian"
            ? "bg-[radial-gradient(circle_at_50%_38%,rgb(229_191_104/14%),transparent_65%),linear-gradient(160deg,#1a0a0c_0%,#291014_55%,#150709_100%)] shadow-[inset_0_1px_0_rgb(242_213_138/18%)]"
            : "bg-paper-deep shadow-[inset_0_1px_0_rgb(255_255_255_/_38%)]",
          className,
        )}
      >
        <img
          src={engraving.customPreviewUrl}
          alt={`Custom design preview for ${product.name}`}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden transition-colors duration-300",
        backdrop === "obsidian"
          ? "bg-[radial-gradient(circle_at_50%_38%,rgb(229_191_104/14%),transparent_65%),linear-gradient(160deg,#1a0a0c_0%,#291014_55%,#150709_100%)] shadow-[inset_0_1px_0_rgb(242_213_138/18%)]"
          : "bg-paper-deep shadow-[inset_0_1px_0_rgb(255_255_255_/_38%)]",
        className,
      )}
    >
      <div
        className="relative h-full w-full transition-transform duration-500 ease-out"
        style={zoomStyle}
      >
        <img src={product.image} alt={product.name} className="h-full w-full object-contain" />
        <div
          className={cn(
            "pointer-events-none absolute flex flex-col items-center justify-center px-1 text-center transition-[border-color,background-color] duration-200",
            product.plate.ink === "paper" ? "engrave-paper" : "engrave-ink",
            font,
            showGuide ? "rounded border border-dashed border-[#c79a32] bg-[#c79a32]/10" : "",
          )}
          style={{
            top: product.plate.top,
            left: product.plate.left,
            width: product.plate.width,
            height: product.plate.height ?? "26%",
          }}
        >
          {showGuide ? (
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#1b0d0f] px-1.5 py-0.5 font-mono text-[8px] font-semibold tracking-wider text-[#f2d58e] uppercase shadow-xs">
              Plate zone
            </span>
          ) : null}
          {engraving.logo ? (
            <img
              src={engraving.logo}
              alt=""
              className={cn("mb-1 max-h-8 max-w-full w-auto object-contain", logoTreatmentClass)}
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
    </div>
  );
}
