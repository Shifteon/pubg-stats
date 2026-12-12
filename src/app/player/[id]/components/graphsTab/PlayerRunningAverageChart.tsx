"use client";

import AreaChart, { AreaSeries } from "@/components/charts/areaChart";
import ChartCard from "@/components/charts/chartCard";
import { trimUnstableStart } from "@/components/charts/chartUtils";
import { DEFAULT_STROKE_COLOR } from "@/constants";
import type { PlayerRunningAverage } from "@/services/statService/types";
import { useMemo } from "react";

interface PlayerRunningAverageChartProps {
  title: string;
  data: PlayerRunningAverage[];
  playerColor?: string;
  decimals?: number;
}

export default function PlayerRunningAverageChart({
  title,
  data,
  playerColor,
  decimals = 1,
}: PlayerRunningAverageChartProps) {
  const chartData = useMemo(
    () =>
      trimUnstableStart(data).map(({ gameNumber, item }) => ({
        game: gameNumber,
        rolling: item.rollingAverage,
        career: item.runningAverage,
      })),
    [data],
  );

  const series = useMemo<AreaSeries[]>(
    () => [
      {
        key: "rolling",
        label: "25-Game Rolling",
        color: playerColor || DEFAULT_STROKE_COLOR,
      },
      {
        key: "career",
        label: "Career Avg",
        color: "#9ca3af",
      },
    ],
    [playerColor],
  );

  return (
    <ChartCard title={title} isEmpty={chartData.length === 0}>
      <AreaChart
        data={chartData}
        xAxisKey="game"
        series={series}
        valueFormatter={(val) => val.toFixed(decimals)}
        labelFormatter={(val) => `Game ${val}`}
      />
    </ChartCard>
  );
}
