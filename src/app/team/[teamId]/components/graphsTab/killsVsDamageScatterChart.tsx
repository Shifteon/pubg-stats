"use client";

import ChartCard from "@/components/charts/chartCard";
import ScatterChart, {
  ScatterPoint,
  ScatterSeries,
} from "@/components/charts/scatterChart";
import { PlayerStatTotals, TeamGameStats } from "@/services/statService";
import { capitalize } from "@/utils/stringUtils";
import { useMemo } from "react";

export interface KillsVsDamageScatterChartProps {
  games: TeamGameStats[];
  players: PlayerStatTotals[];
  selectedMemberIds: string[];
  aspectRatio?: number;
}

export default function KillsVsDamageScatterChart({
  games,
  players,
  selectedMemberIds,
  aspectRatio = 2,
}: KillsVsDamageScatterChartProps) {
  const allSeries = useMemo<ScatterSeries[]>(() => {
    const pointsByPlayer = new Map<string, ScatterPoint[]>();

    games.forEach((game, index) => {
      for (const row of game.gamePlayerStats) {
        let points = pointsByPlayer.get(row.playerId);
        if (!points) {
          points = [];
          pointsByPlayer.set(row.playerId, points);
        }
        points.push({
          x: row.kills ?? 0,
          y: row.damage ?? 0,
          meta: `Game ${index + 1}`,
        });
      }
    });

    return players.map((p) => ({
      key: p.playerId,
      label: capitalize(p.playerName),
      color: p.playerColor,
      data: pointsByPlayer.get(p.playerId) ?? [],
    }));
  }, [games, players]);

  const filteredSeries = useMemo(
    () => allSeries.filter((s) => selectedMemberIds.includes(s.key)),
    [allSeries, selectedMemberIds],
  );

  const maxKills = useMemo(() => {
    let max = 0;
    for (const s of filteredSeries) {
      for (const p of s.data) {
        if (p.x > max) max = p.x;
      }
    }
    return max;
  }, [filteredSeries]);

  const isEmpty =
    filteredSeries.length === 0 ||
    filteredSeries.every((s) => s.data.length === 0);

  return (
    <ChartCard title="Kills vs. Damage" isEmpty={isEmpty}>
      <ScatterChart
        series={filteredSeries}
        xLabel="Kills"
        yLabel="Damage"
        aspectRatio={aspectRatio}
        referenceSegment={[
          { x: 0, y: 0 },
          { x: maxKills + 1, y: (maxKills + 1) * 100 },
        ]}
      />
    </ChartCard>
  );
}
