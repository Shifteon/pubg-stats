"use client";

import ChartCard from "@/components/charts/chartCard";
import { trimUnstableStart } from "@/components/charts/chartUtils";
import LineChart, { LineSeries } from "@/components/charts/lineChart";
import { GameRunningKillStealing, PlayerStatTotals } from "@/services/statService";
import { capitalize } from "@/utils/stringUtils";
import { useMemo } from "react";

export interface KillStealingChartProps {
  data: GameRunningKillStealing[];
  players: PlayerStatTotals[];
  selectedMemberIds: string[];
}

export default function KillStealingChart({
  data,
  players,
  selectedMemberIds,
}: KillStealingChartProps) {
  const chartData = useMemo(
    () =>
      trimUnstableStart(data).map(({ gameNumber, item }) => ({
        game: gameNumber,
        ...item.playerKillStealing,
      })),
    [data],
  );

  const series = useMemo<LineSeries[]>(
    () =>
      players
        .filter((p) => selectedMemberIds.includes(p.playerId))
        .map((p) => ({
          key: p.playerId,
          label: capitalize(p.playerName),
          color: p.playerColor,
        })),
    [players, selectedMemberIds],
  );

  return (
    <ChartCard title="Kill Stealing" isEmpty={chartData.length === 0}>
      <LineChart
        data={chartData}
        xAxisKey="game"
        series={series}
        referenceY={0}
        valueFormatter={(value) => `${value.toFixed(1)}%`}
        labelFormatter={(label) => `Game ${label}`}
      />
    </ChartCard>
  );
}
