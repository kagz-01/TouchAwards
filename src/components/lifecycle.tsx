import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    step: 1 as const,
    title: "Paid via Paystack",
    detail: "Order recorded securely",
  },
  {
    step: 2 as const,
    title: "Approve engraving proof",
    detail: "Check every name before cutting",
  },
  {
    step: 3 as const,
    title: "In production & delivery",
    detail: "Engraved, QC checked & dispatched",
  },
];

export function CeremonialLifecycle({
  activeStep,
  className,
}: {
  activeStep: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <nav
      aria-label="Ceremonial order lifecycle"
      className={cn(
        "grid gap-2.5 rounded-2xl border border-line bg-cream p-3.5 shadow-[var(--shadow-border)] sm:grid-cols-3 sm:gap-3 sm:p-4",
        className,
      )}
    >
      {STEPS.map((item) => {
        const done = item.step < activeStep;
        const current = item.step === activeStep;
        return (
          <div
            key={item.step}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors",
              current
                ? "border-ink bg-paper-deep text-ink"
                : done
                  ? "border-brass/40 bg-paper text-ink"
                  : "border-line/70 bg-paper/50 text-stone",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
                done
                  ? "bg-brass text-[#26090c]"
                  : current
                    ? "bg-ink text-cream"
                    : "border border-line bg-cream text-stone",
              )}
            >
              {done ? <CheckCircle2 className="size-3.5" aria-hidden="true" /> : item.step}
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold leading-tight sm:text-sm">
                {item.title}
              </span>
              <span className="mt-0.5 block text-[11px] leading-snug opacity-80">
                {item.detail}
              </span>
            </span>
          </div>
        );
      })}
    </nav>
  );
}
