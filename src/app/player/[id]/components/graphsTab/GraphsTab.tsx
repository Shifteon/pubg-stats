import { PLAYER_COLOR_MAP } from "@/constants";
import { getPlayerGameHistory } from "@/services/gameService";
import { getPlayerById } from "@/services/playerService";
import {
  getPlayerRunningAverageDamage,
  getPlayerRunningAverageKills,
  getPlayerRunningWinRate,
} from "@/services/statService";
import GraphsView from "./GraphsView";

interface GraphsTabProps {
  playerId: string;
}

export default async function GraphsTab({ playerId }: GraphsTabProps) {
  const [player, runningWinRate, runningAvgKills, runningAvgDamage, games] =
    await Promise.all([
      getPlayerById(playerId),
      getPlayerRunningWinRate(playerId),
      getPlayerRunningAverageKills(playerId),
      getPlayerRunningAverageDamage(playerId),
      getPlayerGameHistory(playerId),
    ]);

  if (!player) return null;

  const playerColor =
    PLAYER_COLOR_MAP[player.name.toLowerCase()] || player.color || "#8884d8";

  return (
    <GraphsView
      playerColor={playerColor}
      runningWinRate={runningWinRate}
      runningAvgKills={runningAvgKills}
      runningAvgDamage={runningAvgDamage}
      games={games}
    />
  );
}
