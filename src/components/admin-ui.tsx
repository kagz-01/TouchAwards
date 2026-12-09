import { Link } from "@tanstack/react-router";
import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui";
import { cn } from "@/lib/utils";

export function AdminPageHeader({
  eyebrow,
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0">
        <Eyebrow>{eyebrow}</Eyebrow>
        <div className="mt-1.5 flex items-center gap-2.5">
          <h1 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">{title}</h1>
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label={`Refresh ${title}`}
              title="Refresh"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-cream text-ink-soft transition-colors hover:border-brass hover:text-ink disabled:opacity-50"
            >
              <RotateCw className={cn("size-4", refreshing && "animate-spin text-brass-deep")} />
            </button>
          ) : null}
        </div>
        {subtitle ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

export function AdminErrorBanner({ error }: { error: string }) {
  if (!error) return null;
  const needsAuth =
    error.includes("authorized admin") ||
    error.includes("not allowed") ||
    error.includes("Unauthorized") ||
    error.includes("Auth is disabled") ||
    error.toLowerCase().includes("authorized");

  return (
    <p
      role="alert"
      className="mt-5 rounded-2xl border border-brass bg-cream p-4 text-sm text-ink shadow-(--shadow-border)"
    >
      {error}
      {needsAuth
        ? " Confirm the TouchAwards Desk password or server-side ADMIN_EMAILS allowlist."
        : ""}
      {needsAuth ? (
        <Link to="/admin/login" className="ml-1.5 font-medium underline underline-offset-4">
          Sign in
        </Link>
      ) : null}
    </p>
  );
}

export function AdminSegmentedFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      {options.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={cn(
              "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
              active
                ? "border-[#1b0d0f] bg-[#1b0d0f] text-[#fffdf8] shadow-2xs"
                : "border-line/85 bg-cream text-ink-soft hover:border-brass/70 hover:text-ink",
            )}
          >
            <span>{option.label}</span>
            {option.count !== undefined ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums leading-none",
                  active ? "bg-white/18 text-white" : "bg-paper-deep text-stone",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function AdminKpiCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-line/85 bg-cream p-4 shadow-2xs transition-colors hover:border-brass/50 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-ink-soft">{label}</p>
        {icon ? (
          <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-line/70 bg-paper text-brass-deep">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 break-words font-display text-2xl font-semibold tracking-tight tabular-nums text-ink sm:text-[28px]">
        {value}
      </p>
      {hint ? <p className="mt-1 truncate text-xs text-stone">{hint}</p> : null}
    </div>
  );
}
