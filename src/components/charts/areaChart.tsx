"use client";

import React, { useId, useMemo } from "react";
import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartTooltip from "./chartTooltip";
import { computeSeriesYDomain, getXAxisInterval } from "./chartUtils";

export interface AreaSeries {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
  showFill?: boolean;
}

export interface AreaChartProps {
  data: Record<string, number | string>[];
  xAxisKey: string;
  series: AreaSeries[];
  referenceY?: number;
  valueFormatter?: (value: number) => string;
  labelFormatter?: (label: string | number) => string;
  aspectRatio?: number;
  isAnimationActive?: boolean;
}

export default function AreaChart({
  data,
  xAxisKey,
  series,
  referenceY,
  valueFormatter,
  labelFormatter,
  aspectRatio = 1.5,
  isAnimationActive = false,
}: AreaChartProps) {
  const chartId = useId();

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
    <RechartsAreaChart
      style={{
        width: "100%",
        height: "100%",
        maxHeight: "70vh",
        aspectRatio,
      }}
      responsive
      data={data}
      margin={{ top: 10, right: 20, bottom: 12, left: 5 }}
    >
      <defs>
        {series.map((s, index) => (
          <linearGradient
            key={s.key}
            id={`${chartId}-area-${index}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="5%" stopColor={s.color} stopOpacity={0.28} />
            <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
          </linearGradient>
        ))}
      </defs>
      <CartesianGrid
        strokeDasharray="3 3"
        vertical={false}
        stroke="hsl(var(--heroui-divider))"
      />
      <XAxis
        dataKey={xAxisKey}
        interval={xAxisInterval}
        domain={["auto", "auto"]}
        height={36}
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
        wrapperStyle={{ fontSize: "12px", paddingTop: "14px" }}
      />

      {referenceY !== undefined && (
        <ReferenceLine
          y={referenceY}
          stroke="hsl(var(--heroui-default-400))"
          strokeWidth={1}
        />
      )}

      {series.map((s, index) => (
        <Area
          key={s.key}
          type="monotone"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
          dataKey={s.key}
          stroke={s.color}
          strokeDasharray={s.dashed ? "4 4" : undefined}
          fill={s.showFill === false ? "none" : `url(#${chartId}-area-${index})`}
          fillOpacity={s.showFill === false ? 0 : 1}
          name={s.label}
          strokeWidth={2}
          isAnimationActive={isAnimationActive}
        />
      ))}
    </RechartsAreaChart>
  );
}
