import type { ChangeEvent } from "react";
import { WORDING, type FontId, type Product } from "@/lib/catalog";
import type { Engraving } from "@/lib/store";
import { Field, TextInput } from "@/components/ui";
import { toast } from "sonner";

const LIMITS = [24, 36, 36];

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

  function setLine(index: number, raw: string) {
    const limit = LIMITS[index] ?? 36;
    const text = raw.slice(0, limit);
    const lines = [...value.lines] as Engraving["lines"];
    lines[index] = text;
    onChange({ ...value, lines });
  }

  function onLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 120_000) {
      toast.error("Use a logo under 120KB so the proof stays light.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange({ ...value, logo: reader.result });
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="grid gap-4">
      {labels.slice(0, product.lines).map((label, index) => (
        <Field
          key={label}
          label={label}
          hint={index === 0 ? "The name is the line people will check twice." : `${value.lines[index].length}/${LIMITS[index]}`}
        >
          <TextInput
            value={value.lines[index]}
            maxLength={LIMITS[index]}
            placeholder={index === 0 ? "As they sign it" : ""}
            onChange={(e) => setLine(index, e.target.value)}
          />
        </Field>
      ))}
      {/\s{2,}| $/.test(value.lines.join(" ")) ? (
        <p className="text-sm text-brass-deep">There’s a stray space. Worth a second look.</p>
      ) : null}
      <div>
        <p className="mb-2 text-sm text-ink-soft">Lettering</p>
        <div className="flex flex-wrap gap-2">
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
              className={
                value.font === id
                  ? "min-h-11 border border-ink bg-ink px-3 text-sm text-cream"
                  : "min-h-11 border border-line bg-cream px-3 text-sm"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {ideas.length > 0 ? (
        <div>
          <p className="mb-2 text-sm text-ink-soft">Suggested wording</p>
          <div className="flex flex-wrap gap-2">
            {ideas.map((lines) => (
              <button
                key={lines.join("|")}
                type="button"
                className="min-h-11 border border-line px-3 text-left text-sm hover:border-brass"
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
      <Field label="Logo (optional)" hint="Shown on the proof. We place it properly before cutting.">
        <input
          type="file"
          accept="image/*"
          onChange={onLogo}
          className="block w-full text-sm file:mr-3 file:min-h-11 file:border-0 file:bg-ink file:px-3 file:text-cream"
        />
      </Field>
      {value.logo ? (
        <button type="button" className="text-left text-sm text-stone underline" onClick={() => onChange({ ...value, logo: undefined })}>
          Remove logo
        </button>
      ) : null}
    </div>
  );
}
