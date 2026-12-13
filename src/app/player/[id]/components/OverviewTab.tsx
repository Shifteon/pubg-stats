import { getPlayerById } from "@/services/playerService";
import {
  getAllPlayersAverages,
  getAllPlayersTotals,
  getPlayerPersonalBests,
  getPlayerRecentForm,
  getPlayerStatRanks,
  getPlayerTeamStats,
  getPlayerTotals,
  getPlayerWinStreaks,
} from "@/services/statService";
import PlaystyleProfileCard from "./overview/PlaystyleProfileCard";
import RecentFormCard from "./overview/RecentFormCard";
import PersonalBestsCard from "./overview/PersonalBestsCard";
import CareerTotalsCard from "./overview/CareerTotalsCard";
import TeamsCard from "./overview/TeamsCard";

interface OverviewTabProps {
  playerId: string;
}

export default async function OverviewTab({ playerId }: OverviewTabProps) {
  const [
    player,
    totals,
    allPlayersTotals,
    allPlayersAverages,
    ranks,
    streaks,
    recentForm,
    personalBests,
    teamStats,
  ] = await Promise.all([
    getPlayerById(playerId),
    getPlayerTotals(playerId),
    getAllPlayersTotals(),
    getAllPlayersAverages(),
    getPlayerStatRanks(playerId),
    getPlayerWinStreaks(playerId),
    getPlayerRecentForm(playerId),
    getPlayerPersonalBests(playerId),
    getPlayerTeamStats(playerId),
  ]);

  if (!player) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <div className="lg:col-span-5">
        <PlaystyleProfileCard
          player={player}
          allPlayersAverages={allPlayersAverages}
          ranks={ranks}
        />
      </div>

      <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
        <RecentFormCard
          recentForm={recentForm}
          totalGamesPlayed={totals.gamesPlayed}
        />
        <PersonalBestsCard personalBests={personalBests} streaks={streaks} />
        <CareerTotalsCard
          totals={totals}
          ranks={ranks}
          allPlayersTotals={allPlayersTotals}
          currentPlayerId={playerId}
        />
        <TeamsCard teamStats={teamStats} />
      </div>
    </div>
  );
}
