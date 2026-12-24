"use client";

import React from "react";

export interface DivergingBarItem {
  label: string;
  value: number;
  baseline: number;
  displayValue: string;
  displayBaseline: string;
}

export interface DivergingBarChartProps {
  data: DivergingBarItem[];
  baselineLabel?: string;
  maxAbsPercent?: number;
}

export default function DivergingBarChart({
  data,
  baselineLabel = "Lifetime",
  maxAbsPercent = 100,
}: DivergingBarChartProps) {
  if (!data || data.length === 0) return null;

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Legend / Scale Hint */}
      <div className="flex items-center justify-between text-[11px] text-default-400 px-0.5">
        <span>Below {baselineLabel}</span>
        <span className="font-medium text-default-500">0% ({baselineLabel})</span>
        <span>Above {baselineLabel}</span>
      </div>

      {/* Rows */}
      <div className="flex flex-col gap-3.5 w-full">
        {data.map((item) => {
          let pctDiff = 0;
          if (item.baseline > 0) {
            pctDiff = ((item.value - item.baseline) / item.baseline) * 100;
          } else if (item.value > 0) {
            pctDiff = maxAbsPercent;
          }

          const roundedPct = Math.abs(pctDiff) < 0.5 ? 0 : Math.round(pctDiff);
          const isPositive = roundedPct > 0;
          const isNegative = roundedPct < 0;
          const barWidthPct = Math.min((Math.abs(pctDiff) / maxAbsPercent) * 100, 100);

          const pctColor = isPositive
            ? "text-success"
            : isNegative
              ? "text-danger"
              : "text-default-400";

          return (
            <div key={item.label} className="flex flex-col gap-1.5 w-full">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-semibold text-foreground">{item.label}</span>
                  <span className="text-xs text-default-400 whitespace-nowrap">
                    {item.displayValue} vs {item.displayBaseline}
                  </span>
                </div>
                <span className={`text-xs font-bold tabular-nums shrink-0 ${pctColor}`}>
                  {isPositive ? "+" : ""}
                  {roundedPct}%
                </span>
              </div>

              <div className="flex items-center w-full h-3 bg-default-100 dark:bg-default-100/60 rounded-full overflow-hidden relative">
                {/* Left track (negative / below baseline) */}
                <div className="w-1/2 h-full flex justify-end">
                  {isNegative && (
                    <div
                      className="h-full bg-danger rounded-l-full transition-all duration-500 ease-out"
                      style={{ width: `${barWidthPct}%` }}
                    />
                  )}
                </div>

                {/* Center baseline divider (0%) */}
                <div className="w-0.5 h-full bg-default-400/70 shrink-0 z-10" />

                {/* Right track (positive / above baseline) */}
                <div className="w-1/2 h-full flex justify-start">
                  {isPositive && (
                    <div
                      className="h-full bg-success rounded-r-full transition-all duration-500 ease-out"
                      style={{ width: `${barWidthPct}%` }}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
