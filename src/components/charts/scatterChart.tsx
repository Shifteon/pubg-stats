"use client";

import React, { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  ReferenceLine,
  ReferenceLineSegment,
  Scatter,
  ScatterChart as RechartsScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltipContainer, formatDefaultChartValue } from "./chartTooltip";

export interface ScatterPoint {
  x: number;
  y: number;
  meta?: string;
}

export interface ScatterSeries {
  key: string;
  label: string;
  color: string;
  data: ScatterPoint[];
}

export interface ScatterChartProps {
  series: ScatterSeries[];
  xLabel?: string;
  yLabel?: string;
  referenceSegment?: ReferenceLineSegment;
  xAllowDecimals?: boolean;
  yAllowDecimals?: boolean;
  xFormatter?: (value: number) => string;
  yFormatter?: (value: number) => string;
  aspectRatio?: number;
  isAnimationActive?: boolean;
}

function computeAxisDomain(
  values: number[],
): [number, number] | ["auto", "auto"] {
  if (values.length === 0) return ["auto", "auto"];

  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    return [Math.max(0, min - 1), max + 1];
  }

  const buffer = (max - min) * 0.05;
  const resolvedMin = min < 0 ? min - buffer : Math.max(0, min - buffer);
  return [resolvedMin, max + buffer];
}

interface TooltipPointPayload {
  payload?: ScatterPoint;
  name?: string | number;
  color?: string;
}

export default function ScatterChart({
  series,
  xLabel = "X",
  yLabel = "Y",
  referenceSegment,
  xAllowDecimals = false,
  yAllowDecimals = false,
  xFormatter = formatDefaultChartValue,
  yFormatter = formatDefaultChartValue,
  aspectRatio = 1.5,
  isAnimationActive = false,
}: ScatterChartProps) {
  const xAxisDomain = useMemo(
    () => computeAxisDomain(series.flatMap((s) => s.data.map((p) => p.x))),
    [series],
  );

  const yAxisDomain = useMemo(
    () => computeAxisDomain(series.flatMap((s) => s.data.map((p) => p.y))),
    [series],
  );

  const hasData = series.some((s) => s.data.length > 0);
  if (!hasData) {
    return (
      <div className="w-full flex items-center justify-center p-8 text-default-400 text-sm">
        No Data Available
      </div>
    );
  }

  return (
    <RechartsScatterChart
      style={{
        width: "100%",
        height: "100%",
        maxHeight: "70vh",
        aspectRatio,
      }}
      responsive
      margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
    >
      <CartesianGrid
        strokeDasharray="3 3"
        stroke="hsl(var(--heroui-divider))"
      />
      <XAxis
        type="number"
        dataKey="x"
        name={xLabel}
        domain={xAxisDomain}
        allowDecimals={xAllowDecimals}
        axisLine={false}
        tickLine={false}
        tick={{ fill: "hsl(var(--heroui-default-500))", fontSize: 12 }}
        tickFormatter={xFormatter}
      />
      <YAxis
        type="number"
        dataKey="y"
        name={yLabel}
        domain={yAxisDomain}
        allowDecimals={yAllowDecimals}
        width="auto"
        axisLine={false}
        tickLine={false}
        tick={{ fill: "hsl(var(--heroui-default-500))", fontSize: 12 }}
        tickFormatter={yFormatter}
      />
      <Tooltip
        cursor={{ strokeDasharray: "3 3" }}
        content={({ active, payload }) => {
          if (!active || !payload || payload.length === 0) return null;

          const first = payload[0] as TooltipPointPayload;
          const point = first.payload;
          if (!point) return null;

          const matchedSeries = series.find((s) => s.data.includes(point));

          return (
            <ChartTooltipContainer>
              {matchedSeries && (
                <div className="flex items-center gap-1.5 font-bold">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: matchedSeries.color }}
                  />
                  <span style={{ color: matchedSeries.color }}>
                    {matchedSeries.label}
                  </span>
                </div>
              )}
              {point.meta && (
                <p className="text-default-400 text-[10px]">{point.meta}</p>
              )}
              <div className="flex flex-col gap-0.5 border-t border-divider pt-1">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-default-500">{xLabel}</span>
                  <span className="font-semibold tabular-nums">
                    {xFormatter(point.x)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-default-500">{yLabel}</span>
                  <span className="font-semibold tabular-nums">
                    {yFormatter(point.y)}
                  </span>
                </div>
              </div>
            </ChartTooltipContainer>
          );
        }}
      />
      <Legend
        iconType="circle"
        wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
      />

      {referenceSegment !== undefined && (
        <ReferenceLine
          segment={referenceSegment}
          ifOverflow="extendDomain"
          stroke="hsl(var(--heroui-default-400))"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      )}

      {series.map((s) => (
        <Scatter
          key={s.key}
          name={s.label}
          data={s.data}
          fill={s.color}
          isAnimationActive
        />
      ))}
    </RechartsScatterChart>
  );
}
