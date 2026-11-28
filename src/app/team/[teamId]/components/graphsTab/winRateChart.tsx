"use client";

import AreaChart, { AreaSeries } from "@/components/charts/areaChart";
import ChartCard from "@/components/charts/chartCard";
import { trimUnstableStart } from "@/components/charts/chartUtils";
import { DEFAULT_STROKE_COLOR } from "@/constants";
import { GameRunningWinRate } from "@/services/statService";
import { useMemo } from "react";

const WIN_RATE_SERIES: AreaSeries[] = [
  {
    key: "winRate",
    label: "Win Rate",
    color: DEFAULT_STROKE_COLOR,
  },
];

export interface WinRateChartProps {
  data: GameRunningWinRate[];
}

export default function WinRateChart({ data }: WinRateChartProps) {
  const chartData = useMemo(
    () =>
      trimUnstableStart(data).map(({ gameNumber, item }) => ({
        game: gameNumber,
        winRate: item.winRate,
      })),
    [data],
  );

  return (
    <ChartCard title="Win Rate" isEmpty={chartData.length === 0}>
      <AreaChart
        data={chartData}
        xAxisKey="game"
        series={WIN_RATE_SERIES}
        valueFormatter={(value) => `${value.toFixed(1)}%`}
        labelFormatter={(label) => `Game ${label}`}
      />
    </ChartCard>
  );
}
