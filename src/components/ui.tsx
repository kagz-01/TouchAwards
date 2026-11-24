import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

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
  return (
    <p className="text-xs font-medium tracking-widest text-brass uppercase">{children}</p>
  );
}
