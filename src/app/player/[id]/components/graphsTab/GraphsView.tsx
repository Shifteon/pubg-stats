"use client";

import type { PlayerGameEntry } from "@/services/gameService";
import type {
  GameRunningWinRate,
  PlayerRunningAverage,
} from "@/services/statService/types";
import PlayerKillsVsDamageScatterChart from "./PlayerKillsVsDamageScatterChart";
import PlayerRunningAverageChart from "./PlayerRunningAverageChart";
import PlayerWinRateChart from "./PlayerWinRateChart";

export interface PlayerGraphsViewProps {
  playerColor: string;
  runningWinRate: GameRunningWinRate[];
  runningAvgKills: PlayerRunningAverage[];
  runningAvgDamage: PlayerRunningAverage[];
  games: PlayerGameEntry[];
}

export default function GraphsView({
  playerColor,
  runningWinRate,
  runningAvgKills,
  runningAvgDamage,
  games,
}: PlayerGraphsViewProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PlayerWinRateChart data={runningWinRate} playerColor={playerColor} />
      <PlayerKillsVsDamageScatterChart games={games} />
      <PlayerRunningAverageChart
        title="Average Kills"
        data={runningAvgKills}
        playerColor={playerColor}
      />
      <PlayerRunningAverageChart
        title="Average Damage"
        data={runningAvgDamage}
        playerColor={playerColor}
        decimals={0}
      />
    </div>
  );
}
