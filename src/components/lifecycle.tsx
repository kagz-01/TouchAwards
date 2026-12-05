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
        "grid gap-2.5 rounded-2xl border border-[#e5bf68]/25 bg-[#1b0d0f] p-3.5 text-[#fff8eb] shadow-[0_14px_32px_rgb(20_8_10/20%)] sm:grid-cols-3 sm:gap-3 sm:p-4",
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
                ? "border-[#e5bf68] bg-white/[0.1] text-[#fff8eb]"
                : done
                  ? "border-[#e5bf68]/40 bg-white/[0.04] text-[#fff8eb]/90"
                  : "border-white/10 bg-white/[0.02] text-[#fff8eb]/55",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold tabular-nums",
                done
                  ? "bg-[#c79a32] text-[#230c0f]"
                  : current
                    ? "bg-[#fff8eb] text-[#230c0f]"
                    : "border border-white/20 text-[#fff8eb]/60",
              )}
            >
              {done ? <CheckCircle2 className="size-3.5" aria-hidden="true" /> : `0${item.step}`}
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
