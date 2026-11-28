"use client";

import ChartCard from "@/components/charts/chartCard";
import { trimUnstableStart } from "@/components/charts/chartUtils";
import LineChart, { LineSeries } from "@/components/charts/lineChart";
import { TEAM_STROKE_COLOR } from "@/constants";
import { GameRunningAverage, PlayerStatTotals } from "@/services/statService";
import { capitalize } from "@/utils/stringUtils";
import { useMemo } from "react";

export interface RunningAverageChartProps {
  title: string;
  data: GameRunningAverage[];
  players: PlayerStatTotals[];
  selectedMemberIds: string[];
}

export default function RunningAverageChart({
  title,
  data,
  players,
  selectedMemberIds,
}: RunningAverageChartProps) {
  const chartData = useMemo(
    () =>
      trimUnstableStart(data).map(({ gameNumber, item }) => ({
        game: gameNumber,
        team: item.teamAverage,
        ...item.playerAverages,
      })),
    [data],
  );

  const series = useMemo<LineSeries[]>(() => {
    const playerSeries = players
      .filter((p) => selectedMemberIds.includes(p.playerId))
      .map((p) => ({
        key: p.playerId,
        label: capitalize(p.playerName),
        color: p.playerColor,
      }));

    return [
      ...playerSeries,
      {
        key: "team",
        label: "Team",
        color: TEAM_STROKE_COLOR,
      },
    ];
  }, [players, selectedMemberIds]);

  return (
    <ChartCard title={title} isEmpty={chartData.length === 0}>
      <LineChart
        data={chartData}
        xAxisKey="game"
        series={series}
        labelFormatter={(label) => `Game ${label}`}
      />
    </ChartCard>
  );
}
