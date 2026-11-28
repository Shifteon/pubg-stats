"use client";

import React, { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartTooltip from "./chartTooltip";
import { computeSeriesYDomain, getXAxisInterval } from "./chartUtils";

export interface LineSeries {
  key: string;
  label: string;
  color: string;
}

export interface LineChartProps {
  data: Record<string, number | string>[];
  xAxisKey: string;
  series: LineSeries[];
  referenceY?: number;
  valueFormatter?: (value: number) => string;
  labelFormatter?: (label: string | number) => string;
  aspectRatio?: number;
  isAnimationActive?: boolean;
}

export default function LineChart({
  data,
  xAxisKey,
  series,
  referenceY,
  valueFormatter,
  labelFormatter,
  aspectRatio = 1.5,
  isAnimationActive = false,
}: LineChartProps) {
  const xAxisInterval = useMemo(
    () => getXAxisInterval(data.length),
    [data.length],
  );

  const yAxisDomain = useMemo(
    () =>
      computeSeriesYDomain(
        data,
        series.map((s) => s.key),
        referenceY,
      ),
    [data, series, referenceY],
  );

  return (
    <RechartsLineChart
      style={{
        width: "100%",
        height: "100%",
        maxHeight: "70vh",
        aspectRatio,
      }}
      responsive
      data={data}
      margin={{ top: 10, right: 20, bottom: 5, left: 5 }}
    >
      <CartesianGrid
        strokeDasharray="3 3"
        vertical={false}
        stroke="hsl(var(--heroui-divider))"
      />
      <XAxis
        dataKey={xAxisKey}
        interval={xAxisInterval}
        domain={["auto", "auto"]}
        axisLine={false}
        tickLine={false}
        tick={{ fill: "hsl(var(--heroui-default-500))", fontSize: 12 }}
      />
      <YAxis
        interval="preserveEnd"
        allowDecimals={false}
        domain={yAxisDomain}
        startOffset={3}
        scale="linear"
        width="auto"
        type="number"
        axisLine={false}
        tickLine={false}
        tick={{ fill: "hsl(var(--heroui-default-500))", fontSize: 12 }}
        tickFormatter={valueFormatter}
      />
      <Tooltip
        content={(props) => (
          <ChartTooltip
            active={props.active}
            label={props.label}
            payload={props.payload}
            valueFormatter={valueFormatter}
            labelFormatter={labelFormatter}
          />
        )}
      />
      <Legend
        iconType="circle"
        wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
      />

      {referenceY !== undefined && (
        <ReferenceLine
          y={referenceY}
          stroke="hsl(var(--heroui-default-400))"
          strokeWidth={1}
        />
      )}

      {series.map((s) => (
        <Line
          key={s.key}
          type="monotone"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
          dataKey={s.key}
          stroke={s.color}
          name={s.label}
          strokeWidth={2}
          isAnimationActive={isAnimationActive}
        />
      ))}
    </RechartsLineChart>
  );
}
