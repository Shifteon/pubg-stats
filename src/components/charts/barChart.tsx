"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart as RechartsBarChart,
  BarShapeProps,
  CartesianGrid,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartTooltip from "./chartTooltip";

export interface BarChartItem {
  label: string;
  value: number;
  color?: string;
}

export interface BarChartProps {
  data: BarChartItem[];
  seriesLabel?: string;
  valueFormatter?: (value: number) => string;
  aspectRatio?: number;
  sortDescending?: boolean;
}

export default function BarChart({
  data,
  seriesLabel = "Total",
  valueFormatter,
  aspectRatio = 1.618,
  sortDescending = true,
}: BarChartProps) {
  const chartData = useMemo(() => {
    if (!sortDescending) return data;
    return [...data].sort((a, b) => b.value - a.value);
  }, [data, sortDescending]);

  return (
    <RechartsBarChart
      style={{
        width: "100%",
        maxWidth: "1000px",
        maxHeight: "70vh",
        aspectRatio,
      }}
      responsive
      data={chartData}
    >
      <CartesianGrid
        strokeDasharray="3 3"
        vertical={false}
        stroke="hsl(var(--heroui-divider))"
      />
      <XAxis
        dataKey="label"
        axisLine={false}
        tickLine={false}
        tick={{ fill: "hsl(var(--heroui-default-500))", fontSize: 12 }}
      />
      <YAxis
        width="auto"
        axisLine={false}
        tickLine={false}
        tick={{ fill: "hsl(var(--heroui-default-500))", fontSize: 12 }}
        tickFormatter={valueFormatter}
      />
      <Tooltip
        cursor={{ fill: "hsl(var(--heroui-default-100))", opacity: 0.5 }}
        content={(props) => (
          <ChartTooltip
            active={props.active}
            label={props.label}
            payload={props.payload}
            valueFormatter={valueFormatter}
          />
        )}
      />
      <Bar
        dataKey="value"
        name={seriesLabel}
        radius={[6, 6, 0, 0]}
        maxBarSize={64}
        shape={(props: BarShapeProps) => {
          const item = props.payload as BarChartItem | undefined;
          return (
            <Rectangle
              {...props}
              fill={item?.color ?? "hsl(var(--heroui-primary))"}
            />
          );
        }}
      />
    </RechartsBarChart>
  );
}
