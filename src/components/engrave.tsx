import type { ChangeEvent } from "react";
import { useEffect, useId, useRef } from "react";
import { WORDING, type FontId, type Product } from "@/lib/catalog";
import { getBrandingMethod, getBrandingProfile } from "@/lib/branding";
import type { Engraving } from "@/lib/store";
import { Field, TextInput } from "@/components/ui";
import { toast } from "sonner";

const LIMITS = [24, 36, 36];
const MAX_LOGO_BYTES = 512 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

export function EngraveFields({
  product,
  value,
  onChange,
}: {
  product: Product;
  value: Engraving;
  onChange: (next: Engraving) => void;
}) {
  const labels = ["Name", "Award line", "Organisation or year"];
  const ideas = product.subs.flatMap((id) => WORDING[id]?.lines ?? []).slice(0, 4);
  const brandingProfile = getBrandingProfile(product);
  const brandingMethod = getBrandingMethod(product, value.brandingMethod);
  const methodGroupId = useId();
  const valueRef = useRef(value);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  function setLine(index: number, raw: string) {
    const limit = LIMITS[index] ?? 36;
    const text = raw.slice(0, limit);
    const lines = [...value.lines] as Engraving["lines"];
    lines[index] = text;
    onChange({ ...value, lines });
  }

  function onLogo(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      toast.error("Choose a PNG, JPG, WebP, or SVG logo.");
      input.value = "";
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Choose a logo no larger than 512KB so it can travel with your cart.");
      input.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== "string") {
        toast.error("We couldn't read that logo file. Try exporting it as a PNG or SVG.");
        input.value = "";
        return;
      }

      const image = new Image();
      image.onload = () => {
        if (image.naturalWidth > 6000 || image.naturalHeight > 6000) {
          toast.error("Please use a logo image no larger than 6000 by 6000 pixels.");
          input.value = "";
          return;
        }
        onChange({ ...valueRef.current, logo: dataUrl });
      };
      image.onerror = () => {
        toast.error("That file isn't a readable image. Try exporting it as a PNG or SVG.");
        input.value = "";
      };
      image.src = dataUrl;
    };
    reader.onerror = () => {
      toast.error("We couldn't read that logo file. Try exporting it as a PNG or SVG.");
      input.value = "";
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Wording</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Add the lines you want on the award. Character limits help keep lettering legible.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  lines: [
                    "AMINA HASSAN",
                    "Excellence Award",
                    product.lines === 3 ? `Nairobi · ${new Date().getFullYear()}` : "",
                  ],
                })
              }
              className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-[11px] font-medium text-brass-deep hover:border-brass"
            >
              Sample lines
            </button>
            {value.lines.some((line) => line.trim().length > 0) ? (
              <button
                type="button"
                onClick={() => onChange({ ...value, lines: ["", "", ""] })}
                className="rounded-full border border-line bg-cream px-2.5 py-1 font-mono text-[11px] text-stone hover:border-brass hover:text-ink"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
        {labels.slice(0, product.lines).map((label, index) => (
          <Field
            key={label}
            label={label}
            hint={
              index === 0
                ? "The name is the line people will check twice."
                : `${value.lines[index].length}/${LIMITS[index]}`
            }
          >
            <TextInput
              className="rounded-lg"
              value={value.lines[index]}
              maxLength={LIMITS[index]}
              placeholder={index === 0 ? "As they sign it" : ""}
              onChange={(e) => setLine(index, e.target.value)}
            />
          </Field>
        ))}
      </div>
      {value.lines.some((line) => /\s{2,}| $/.test(line)) ? (
        <p className="text-sm text-brass-deep">There’s a stray space. Worth a second look.</p>
      ) : null}
      <div className="border-t border-line pt-4">
        <p className="mb-2 text-sm font-medium text-ink">Lettering style</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lettering style">
          {(
            [
              ["classic", "Classic"],
              ["modern", "Modern"],
              ["caps", "Capitals"],
            ] as [FontId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ ...value, font: id })}
              aria-pressed={value.font === id}
              className={
                value.font === id
                  ? "min-h-11 rounded-lg border border-ink bg-ink px-4 text-sm text-cream transition-colors focus-visible:outline-2 focus-visible:outline-brass"
                  : "min-h-11 rounded-lg border border-line bg-cream px-4 text-sm transition-colors hover:border-brass focus-visible:outline-2 focus-visible:outline-brass"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <fieldset className="grid gap-3 border-t border-line pt-4">
        <legend className="text-sm font-medium text-ink">Marking method</legend>
        <div className="rounded-xl border border-line bg-paper p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-brass-deep">
            Available face
          </p>
          <p className="mt-1 text-sm font-medium">{brandingProfile.surfaceLabel}</p>
          <p className="mt-1 text-xs text-stone">{brandingProfile.surfaceNote}</p>
        </div>
        {brandingProfile.methods.length > 1 ? (
          <div className="grid gap-2">
            {brandingProfile.methods.map((method) => (
              <label
                key={method.id}
                className={
                  brandingMethod?.id === method.id
                    ? "flex cursor-pointer gap-3 rounded-xl border border-ink bg-paper-deep p-3 transition-colors"
                    : "flex cursor-pointer gap-3 rounded-xl border border-line bg-cream p-3 transition-colors hover:border-brass"
                }
              >
                <input
                  type="radio"
                  name={`branding-${product.slug}-${methodGroupId}`}
                  value={method.id}
                  checked={brandingMethod?.id === method.id}
                  onChange={() => onChange({ ...value, brandingMethod: method.id })}
                  className="mt-1 accent-brass"
                />
                <span className="grid gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-ink">{method.label}</span>
                    <span className="rounded-full border border-brass/35 bg-paper px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-brass-deep">
                      {method.treatment}
                    </span>
                  </span>
                  <span className="text-xs text-stone">{method.detail}</span>
                </span>
              </label>
            ))}
          </div>
        ) : brandingMethod ? (
          <div className="rounded-xl border border-line bg-cream p-3">
            <p className="text-sm font-medium">{brandingMethod.label}</p>
            <p className="mt-1 text-xs text-stone">{brandingMethod.detail}</p>
          </div>
        ) : (
          <p className="rounded-xl border border-line bg-cream p-3 text-sm text-ink-soft">
            No marking method is selected for this mixed-material face. Use the preview as a guide
            and confirm the face and process with the team.
          </p>
        )}
        <p className="text-xs leading-relaxed text-stone">
          Confirm the final face, contrast, process, and any related price with the team before
          ordering.
        </p>
      </fieldset>
      {ideas.length > 0 ? (
        <div className="border-t border-line pt-4">
          <p className="mb-2 text-sm font-medium text-ink">Suggested wording</p>
          <div className="flex flex-wrap gap-2">
            {ideas.map((lines) => (
              <button
                key={lines.join("|")}
                type="button"
                className="min-h-11 rounded-lg border border-line bg-cream px-3 text-left text-sm transition-colors hover:border-brass focus-visible:outline-2 focus-visible:outline-brass"
                onClick={() =>
                  onChange({
                    ...value,
                    lines: [value.lines[0], lines[1] ?? "", lines[2] ?? ""],
                  })
                }
              >
                {lines.filter(Boolean).slice(1).join(" · ") || lines[0]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="border-t border-line pt-4">
        <Field
          label="Logo for preview (optional)"
          hint="PNG or SVG gives the cleanest preview. For print production, our team will ask for your original vector/high-res file with your proof."
        >
          <input
            ref={logoInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={onLogo}
            className="block w-full rounded-xl border border-dashed border-line bg-paper p-3 text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-brand-burgundy file:px-3 file:text-white file:transition-colors hover:file:bg-brand-burgundy-hover"
          />
        </Field>
      </div>
      {value.logo ? (
        <div className="grid gap-2 rounded-xl border border-line bg-paper p-4">
          <label className="grid gap-1 text-sm text-ink-soft">
            Logo size
            <input
              type="range"
              min={0.65}
              max={1.35}
              step={0.05}
              value={value.logoScale ?? 1}
              onChange={(e) => onChange({ ...value, logoScale: Number(e.target.value) })}
              className="accent-brass"
            />
          </label>
          <div className="flex items-center justify-between gap-3 text-xs text-stone">
            <span>Small</span>
            <span>Adjust the mark inside the available face area.</span>
            <span>Large</span>
          </div>
          <button
            type="button"
            className="min-h-11 w-fit text-left text-sm text-stone underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-brass"
            onClick={() => {
              onChange({ ...value, logo: undefined, logoScale: 1 });
              if (logoInputRef.current) logoInputRef.current.value = "";
            }}
          >
            Remove logo
          </button>
        </div>
      ) : null}
    </div>
  );
}
