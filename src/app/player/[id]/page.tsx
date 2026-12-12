import { Suspense } from "react";
import { notFound } from "next/navigation";
import PlayerStatsView, { HeaderBestStat } from "./components/playerStatsView";
import OverviewTab from "./components/OverviewTab";
import GraphsTab from "./components/graphsTab/GraphsTab";
import Dashboard from "@/components/dashboard/Dashboard";
import { getPlayerById } from "@/services/playerService";
import {
  getAllPlayersAverages,
  getPlayerStatRanks,
  getPlayerTeamStats,
  getPlayerTotals,
  getPlayerWinStreaks,
  RankedStatKey,
} from "@/services/statService";
import { Player } from "@/types";

interface PlayerPageProps {
  params: Promise<{ id: string }>;
}

const STAT_DISPLAY_LABELS: Record<RankedStatKey, string> = {
  damage: "Damage",
  kills: "Kills",
  winRate: "Win Rate",
  assists: "Assists",
  rescues: "Rescues",
  recalls: "Recalls",
};

const STAT_PRIORITY: readonly RankedStatKey[] = [
  "damage",
  "kills",
  "winRate",
  "assists",
  "rescues",
  "recalls",
];

export default async function PlayerPage({ params }: PlayerPageProps) {
  const { id } = await params;

  const playerMeta = await getPlayerById(id);
  if (!playerMeta) {
    notFound();
  }

  const [totals, allAverages, ranks, streaks, teamStats] = await Promise.all([
    getPlayerTotals(id),
    getAllPlayersAverages(),
    getPlayerStatRanks(id),
    getPlayerWinStreaks(id),
    getPlayerTeamStats(id),
  ]);

  const playerAvg = allAverages.find((p) => p.playerId === id);

  let bestKey: RankedStatKey = "damage";
  let bestRank = Number.MAX_SAFE_INTEGER;
  for (const key of STAT_PRIORITY) {
    if (ranks.averages[key] < bestRank) {
      bestRank = ranks.averages[key];
      bestKey = key;
    }
  }

  const rawBestValue = playerAvg ? playerAvg[bestKey] : 0;
  const bestStat: HeaderBestStat = {
    label: STAT_DISPLAY_LABELS[bestKey],
    formattedValue:
      bestKey === "winRate"
        ? `${rawBestValue.toFixed(1)}%`
        : `${rawBestValue.toFixed(1)}/gm`,
    rank: bestRank === Number.MAX_SAFE_INTEGER ? 1 : bestRank,
  };

  const mostPlayedTeam =
    [...teamStats].sort((a, b) => b.gamesPlayed - a.gamesPlayed)[0]?.teamName ??
    "N/A";

  const gp = totals.gamesPlayed;
  const playerForDashboard: Player = {
    ...playerMeta,
    playerAverages: {
      playerId: id,
      kills: gp > 0 ? totals.kills / gp : 0,
      assists: gp > 0 ? totals.assists / gp : 0,
      damage: gp > 0 ? totals.damage / gp : 0,
      rescues: gp > 0 ? totals.rescues / gp : 0,
      recalls: gp > 0 ? totals.recalls / gp : 0,
    },
    totalGamesPlayed: gp,
    totalWins: totals.wins,
    totalLosses: gp - totals.wins,
    winRate: gp > 0 ? (totals.wins / gp) * 100 : 0,
    winStreak: streaks.currentStreak,
    mostPlayedTeam,
    playerTeamStats: teamStats,
  };

  return (
    <div className="container mx-auto p-4">
      <Suspense
        fallback={
          <div className="w-full py-12 flex justify-center items-center text-default-500">
            Loading Player Stats...
          </div>
        }
      >
        <PlayerStatsView
          player={playerMeta}
          totals={totals}
          bestStat={bestStat}
          mostPlayedTeam={mostPlayedTeam}
          currentStreak={streaks.currentStreak}
          overviewTab={<OverviewTab playerId={id} />}
          graphsTab={<GraphsTab playerId={id} />}
          dashboardTab={<Dashboard player={playerForDashboard} />}
        />
      </Suspense>
    </div>
  );
}
