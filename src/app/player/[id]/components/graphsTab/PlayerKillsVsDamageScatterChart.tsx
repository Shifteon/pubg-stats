"use client";

import ChartCard from "@/components/charts/chartCard";
import ScatterChart, {
  ScatterPoint,
  ScatterSeries,
} from "@/components/charts/scatterChart";
import type { PlayerGameEntry } from "@/services/gameService";
import { format } from "date-fns";
import { useMemo } from "react";

interface PlayerKillsVsDamageScatterChartProps {
  games: PlayerGameEntry[];
}

const WIN_COLOR = "#17c964";
const LOSS_COLOR = "#f31260";

export default function PlayerKillsVsDamageScatterChart({
  games,
}: PlayerKillsVsDamageScatterChartProps) {
  const { series, maxKills } = useMemo(() => {
    const winPoints: ScatterPoint[] = [];
    const lossPoints: ScatterPoint[] = [];
    let maxK = 0;

    games.forEach((game, index) => {
      if (game.kills > maxK) maxK = game.kills;

      const dateLabel = game.playedAt
        ? format(new Date(game.playedAt), "MMM d, yyyy")
        : `Game ${index + 1}`;

      const point: ScatterPoint = {
        x: game.kills,
        y: game.damage,
        meta: `${dateLabel} · ${game.teamName}`,
      };

      if (game.isWin) {
        winPoints.push(point);
      } else {
        lossPoints.push(point);
      }
    });

    const list: ScatterSeries[] = [
      {
        key: "wins",
        label: `Wins (${winPoints.length})`,
        color: WIN_COLOR,
        data: winPoints,
      },
      {
        key: "losses",
        label: `Losses (${lossPoints.length})`,
        color: LOSS_COLOR,
        data: lossPoints,
      },
    ];

    return { series: list, maxKills: maxK };
  }, [games]);

  return (
    <ChartCard
      title="Kills vs. Damage"
      subtitle="Dashed line: 100 damage per kill"
      isEmpty={games.length === 0}
    >
      <ScatterChart
        series={series}
        xLabel="Kills"
        yLabel="Damage"
        referenceSegment={[
          { x: 0, y: 0 },
          { x: maxKills, y: maxKills * 100 },
        ]}
      />
    </ChartCard>
  );
}
