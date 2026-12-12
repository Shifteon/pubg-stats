"use client";

import AreaChart, { AreaSeries } from "@/components/charts/areaChart";
import ChartCard from "@/components/charts/chartCard";
import { trimUnstableStart } from "@/components/charts/chartUtils";
import { DEFAULT_STROKE_COLOR } from "@/constants";
import type { GameRunningWinRate } from "@/services/statService/types";
import { useMemo } from "react";

interface PlayerWinRateChartProps {
  data: GameRunningWinRate[];
  playerColor?: string;
  squadAvgWinRate?: number;
}

export default function PlayerWinRateChart({
  data,
  playerColor,
  squadAvgWinRate,
}: PlayerWinRateChartProps) {
  const chartData = useMemo(
    () =>
      trimUnstableStart(data).map(({ gameNumber, item }) => ({
        game: gameNumber,
        winRate: item.winRate,
      })),
    [data],
  );

  const series = useMemo<AreaSeries[]>(
    () => [
      {
        key: "winRate",
        label: "Win Rate",
        color: playerColor || DEFAULT_STROKE_COLOR,
      },
    ],
    [playerColor],
  );

  return (
    <ChartCard title="Running Win Rate" isEmpty={chartData.length === 0}>
      <AreaChart
        data={chartData}
        xAxisKey="game"
        series={series}
        referenceY={squadAvgWinRate}
        valueFormatter={(value) => `${value.toFixed(1)}%`}
        labelFormatter={(label) => `Game ${label}`}
      />
    </ChartCard>
  );
}
