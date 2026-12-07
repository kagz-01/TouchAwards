import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type BackDestination = "/shop" | "/categories" | "/inspiration" | "/help" | "/cart" | "/orders";

export function BackLink({
  to,
  label,
  className,
  preferHistory = true,
}: {
  to: BackDestination;
  label: string;
  className?: string;
  preferHistory?: boolean;
}) {
  return (
    <Link
      to={to}
      onClick={(event) => {
        if (preferHistory && typeof window !== "undefined" && window.history.length > 1) {
          event.preventDefault();
          window.history.back();
        }
      }}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-cream px-4 text-sm font-medium text-ink transition-colors hover:border-brass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
        className,
      )}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

const buttonStyles = {
  primary: "bg-ink text-cream hover:bg-ink-soft",
  brass: "bg-brass text-cream hover:bg-brass-deep",
  ghost: "border border-line bg-cream text-ink hover:border-brass",
  quiet: "text-ink underline decoration-line underline-offset-4 hover:decoration-brass",
} as const;

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        buttonStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export const fieldClass =
  "min-h-11 w-full border border-line bg-cream px-3 text-base text-ink outline-none transition-colors placeholder:text-stone focus:border-brass";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-ink-soft">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs leading-relaxed text-stone">{hint}</span> : null}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, props.className)} {...props} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, "min-h-28 py-3", props.className)} {...props} />;
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldClass, props.className)} {...props} />;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium tracking-widest text-brass uppercase">{children}</p>;
}

/** Ceremonial hairline divider with optional folio index & engraving diamond. */
export function CeremonialRule({
  index,
  label,
  className,
}: {
  index?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("mx-auto flex max-w-6xl items-center gap-3 px-4 sm:px-6", className)}
      role="separator"
    >
      <span className="ceremonial-rule-line" aria-hidden="true" />
      <span className="inline-flex shrink-0 items-center gap-2 text-[11px] tracking-[0.2em] text-stone uppercase">
        <span className="size-1.5 rotate-45 bg-brass" aria-hidden="true" />
        {index ? <span className="font-mono text-brass-deep">{index}</span> : null}
        {label ? <span>{label}</span> : null}
      </span>
      <span className="ceremonial-rule-line ceremonial-rule-line--reverse" aria-hidden="true" />
    </div>
  );
}

export type MarqueeItem = {
  label: string;
  detail?: string;
};

/**
 * Seamless dual-track auto-scrolling strip. Pauses on hover/focus and degrades
 * cleanly to a static multi-line wrap under `prefers-reduced-motion`.
 */
export function CeremonialMarquee({
  items,
  ariaLabel,
  className,
}: {
  items: readonly MarqueeItem[];
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      aria-label={ariaLabel}
      className={cn(
        "ceremonial-marquee border-y border-line/80 bg-paper-deep/55 py-2.5",
        className,
      )}
    >
      <div className="ceremonial-marquee-track">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1}
            className={cn(
              "flex shrink-0 items-center gap-6 px-3 text-xs tracking-wide text-ink-soft sm:gap-8 sm:text-[13px]",
              copy === 1 && "ceremonial-marquee-duplicate",
            )}
          >
            {items.map((item, idx) => (
              <li
                key={`${copy}-${idx}-${item.label}`}
                className="flex shrink-0 items-center gap-2.5"
              >
                <span className="size-1.5 rotate-45 bg-brass" aria-hidden="true" />
                <span className="font-medium text-ink">{item.label}</span>
                {item.detail ? (
                  <span className="font-mono text-[11px] text-brass-deep">{item.detail}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
