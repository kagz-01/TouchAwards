import { useState } from "react";
import type { DailyTrendPoint } from "@/lib/analytics/queries.server";
import { kes } from "@/lib/utils";

export interface AwardFunnelStep {
  step: string;
  count: number;
}

/**
 * Interactive SVG area & trend chart for TouchAwards Orders, Paid Orders & Bulk Quotes.
 */
export function OrdersTrendChart({ data }: { data: DailyTrendPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="flex h-52 items-center justify-center text-sm text-stone">
        No order activity recorded yet for this range.
      </div>
    );
  }

  const width = 760;
  const height = 220;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(4, ...data.map((d) => Math.max(d.orders, d.paidOrders, d.quotes)));
  const xAt = (i: number) =>
    data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW;
  const yAt = (v: number) => padT + plotH - (v / maxVal) * plotH;

  const buildPath = (key: "orders" | "paidOrders" | "quotes") =>
    data
      .map((d, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(d[key]).toFixed(1)}`)
      .join(" ");

  const ordersArea = `${buildPath("orders")} L${xAt(data.length - 1).toFixed(1)},${(
    padT + plotH
  ).toFixed(1)} L${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const gridTicks = [0, 0.5, 1].map((ratio) => ({
    y: padT + plotH * (1 - ratio),
    val: Math.round(maxVal * ratio),
  }));

  const labelStep = Math.max(1, Math.ceil(data.length / 7));
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-brand-burgundy" />
            Orders created
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-brass" />
            Paid receipts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-emerald-600" />
            Quote requests
          </span>
        </div>

        {activePoint ? (
          <div className="flex flex-wrap items-center gap-3 rounded-full bg-ink px-3 py-1 text-xs text-cream shadow-sm">
            <span className="font-semibold text-brass">{activePoint.label}</span>
            <span>{activePoint.orders} orders</span>
            <span>{activePoint.paidOrders} paid</span>
            <span>{kes(activePoint.revenueKes)}</span>
          </div>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible select-none sm:h-56"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="taOrdersFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#712125" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#712125" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick) => (
          <g key={tick.val}>
            <line
              x1={padL}
              x2={width - padR}
              y1={tick.y}
              y2={tick.y}
              stroke="#dfcfb7"
              strokeDasharray="3 3"
            />
            <text x={padL - 8} y={tick.y + 4} textAnchor="end" className="fill-stone text-[10px]">
              {tick.val}
            </text>
          </g>
        ))}

        <path d={ordersArea} fill="url(#taOrdersFill)" />
        <path
          d={buildPath("orders")}
          fill="none"
          stroke="#712125"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d={buildPath("paidOrders")}
          fill="none"
          stroke="#c79a32"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d={buildPath("quotes")}
          fill="none"
          stroke="#059669"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />

        {data.map((d, i) => {
          const x = xAt(i);
          const colW = data.length > 1 ? plotW / (data.length - 1) : plotW;
          const isHovered = hoverIdx === i;
          return (
            <g key={d.date}>
              {i % labelStep === 0 ? (
                <text x={x} y={height - 6} textAnchor="middle" className="fill-stone text-[10px]">
                  {d.label}
                </text>
              ) : null}
              {isHovered ? (
                <>
                  <line
                    x1={x}
                    x2={x}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="#712125"
                    strokeOpacity="0.35"
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={x}
                    cy={yAt(d.orders)}
                    r="4.5"
                    fill="#712125"
                    stroke="#fff"
                    strokeWidth="2"
                  />
                  <circle
                    cx={x}
                    cy={yAt(d.paidOrders)}
                    r="4"
                    fill="#c79a32"
                    stroke="#fff"
                    strokeWidth="2"
                  />
                </>
              ) : null}
              <rect
                x={Math.max(padL, x - colW / 2)}
                y={padT}
                width={Math.max(12, colW)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Horizontal workshop progression pipeline for TouchAwards orders.
 */
export function ProductionFunnel({ steps }: { steps: AwardFunnelStep[] }) {
  const max = Math.max(1, steps[0]?.count ?? 1);
  return (
    <div className="space-y-3">
      {steps.map((step, idx) => {
        const pct = Math.round((step.count / max) * 100);
        const dropPct =
          idx > 0 && steps[idx - 1].count > 0
            ? Math.round((step.count / steps[idx - 1].count) * 100)
            : 100;
        const barColors = [
          "bg-ink",
          "bg-brand-burgundy",
          "bg-brass",
          "bg-brass-deep",
          "bg-emerald-600",
        ];
        return (
          <div key={step.step} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">{step.step}</span>
              <span className="text-stone tabular-nums">
                <strong className="text-ink">{step.count.toLocaleString()}</strong>
                {idx > 0 ? (
                  <span className="ml-1.5 text-[11px]">({dropPct}% step rate)</span>
                ) : null}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-paper-deep">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  barColors[idx % barColors.length]
                }`}
                style={{ width: `${Math.max(pct, step.count > 0 ? 4 : 0)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
