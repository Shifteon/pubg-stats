import {
  getMilestonePaceForTeam,
  getPlayerMilestonesMet,
  getTeamMilestonesMet,
  MilestoneMeasure,
} from "@/services/milestoneService";
import MilestoneProgressBar from "@/components/milestones/MilestoneProgressBar";
import { db } from "@/db";
import { players as playersTable, teamPlayers } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface MilestonesTabProps {
  teamId: string;
}

export default async function MilestonesTab({ teamId }: MilestonesTabProps) {
  const teamMilestonesResult = await getTeamMilestonesMet(teamId);
  const teamMilestonesMet = teamMilestonesResult.milestonesMet;
  const teamCurrentStats = teamMilestonesResult.currentStats;

  const pacePerMeasure: Record<string, number> = {};
  for (const m of Object.keys(teamMilestonesMet)) {
    pacePerMeasure[m] = await getMilestonePaceForTeam(
      teamId,
      m as keyof typeof teamMilestonesMet,
    );
  }

  // TODO: Move this to a service?
  // const players = await db
  //   .select({
  //     playerId: teamPlayers.playerId,
  //     playerName: playersTable.name,
  //   })
  //   .from(teamPlayers)
  //   .innerJoin(playersTable, eq(teamPlayers.playerId, playersTable.id))
  //   .where(eq(teamPlayers.teamId, teamId));

  // const playerMilestonesMet = [];
  // for (const player of players) {
  //   const playerMilestonesResult = await getPlayerMilestonesMet(
  //     player.playerId,
  //     teamId,
  //   );
  //   playerMilestonesMet.push({
  //     name: player.playerName,
  //     currentStats: playerMilestonesResult.currentStats,
  //     milestonesMet: playerMilestonesResult.milestonesMet,
  //   });
  // }

  return (
    <div>
      <h2 className="text-3xl mb-4">Team Milestones</h2>
      <div className="w-full flex flex-col gap-3">
        {Object.keys(teamMilestonesMet).map((m, i) => (
          <MilestoneProgressBar
            measure={m as keyof typeof teamMilestonesMet}
            milestoneProgress={
              teamMilestonesMet[m as keyof typeof teamMilestonesMet]
            }
            currentStat={
              teamCurrentStats[m as keyof typeof teamMilestonesMet] || 0
            }
            pace={pacePerMeasure[m]}
            key={i}
          />
        ))}
      </div>
      {/* <h2 className="text-3xl mb-4">Team Player Milestones</h2>
      {playerMilestonesMet.map((player) => (
        <>
          <h3>{player.name}</h3>
          {Object.keys(player.milestonesMet).map((m, i) => (
            <MilestoneProgressBar
              measure={m as keyof typeof player.milestonesMet}
              milestoneProgress={
                player.milestonesMet[m as keyof typeof player.milestonesMet]
              }
              currentStat={
                player.currentStats[m as keyof typeof player.milestonesMet] || 0
              }
              key={i}
            />
          ))}
        </>
      ))} */}
    </div>
  );
}
