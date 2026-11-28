import {
  getRunningAverageDamage,
  getRunningAverageKills,
  getRunningKillStealing,
  getRunningWinRate,
  getTeamPlayerTotals,
  getTeamStatsByGame,
} from "@/services/statService";
import GraphsView from "./graphsView";

export default async function GraphsTab({ teamId }: { teamId: string }) {
  const [
    playerTotals,
    runningAvgKills,
    runningAvgDamage,
    runningWinRate,
    runningKillStealing,
    teamStatsByGame,
  ] = await Promise.all([
    getTeamPlayerTotals(teamId),
    getRunningAverageKills(teamId),
    getRunningAverageDamage(teamId),
    getRunningWinRate(teamId),
    getRunningKillStealing(teamId),
    getTeamStatsByGame(teamId),
  ]);

  return (
    <GraphsView
      playerTotals={playerTotals}
      runningAvgKills={runningAvgKills}
      runningAvgDamage={runningAvgDamage}
      runningWinRate={runningWinRate}
      runningKillStealing={runningKillStealing}
      teamStatsByGame={teamStatsByGame}
    />
  );
}
