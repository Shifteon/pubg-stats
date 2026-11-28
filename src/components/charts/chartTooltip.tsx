"use client";

import React from "react";

export function formatDefaultChartValue(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function ChartTooltipContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="p-2.5 rounded-lg border shadow-md bg-content1/95 backdrop-blur-sm border-divider text-foreground text-xs flex flex-col gap-1.5">
      {children}
    </div>
  );
}

export interface ChartTooltipPayloadItem {
  name?: string | number;
  value?: number | string | readonly (number | string)[];
  color?: string;
}

export interface ChartTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: readonly ChartTooltipPayloadItem[];
  valueFormatter?: (value: number) => string;
  labelFormatter?: (label: string | number) => string;
}

export default function ChartTooltip({
  active,
  label,
  payload,
  valueFormatter = formatDefaultChartValue,
  labelFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const formattedLabel =
    label !== undefined
      ? labelFormatter
        ? labelFormatter(label)
        : String(label)
      : undefined;

  return (
    <ChartTooltipContainer>
      {formattedLabel !== undefined && (
        <p className="font-medium text-default-500 border-b border-divider pb-1">
          {formattedLabel}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {payload.map((entry, index) => {
          const numericValue = Number(entry.value);
          const displayValue = Number.isNaN(numericValue)
            ? String(entry.value ?? "")
            : valueFormatter(numericValue);

          return (
            <div
              key={`${String(entry.name ?? index)}`}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color ?? "currentColor" }}
                />
                <span className="text-default-600">{entry.name}</span>
              </div>
              <span className="font-semibold tabular-nums">{displayValue}</span>
            </div>
          );
        })}
      </div>
    </ChartTooltipContainer>
  );
}
