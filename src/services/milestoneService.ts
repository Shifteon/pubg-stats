import { gamePlayerStats, games, measure, milestoneMet, milestones, milestonesInsertType, milestonesSelectType } from "@/db/schema";
import { db } from "@/db";
import { selectMilestones } from "@/repositories/milestonesRepository";
import { asc, eq, gte, SQL, sql } from "drizzle-orm";
import { Err } from "@/types/result";

type MilestoneLevel = "player" | "team" | "teamPlayer";

const PARTITION_BY: Record<MilestoneLevel, SQL> = {
  player: sql`${gamePlayerStats.playerId}`,
  team: sql`${games.teamId}`,
  teamPlayer: sql`${games.teamId}, ${gamePlayerStats.playerId}`,
};

const MEASURE_TO_COLUMN = {
  "kills": gamePlayerStats.kills,
  "damage": gamePlayerStats.damage,
  "assists": gamePlayerStats.assists,
  "rescues": gamePlayerStats.rescues,
  "recalls": gamePlayerStats.recalls,
  "wins": games.isWin,
}

export const createMilestone = async (milestone: milestonesInsertType): Promise<Err | null> => {
  const dbMilestone = await db.insert(milestones).values(milestone).returning();
  if (dbMilestone.length <= 0) {
    return "Failed to insert milestone";
  }
  // should always only return one result since we only insert one milestone
  await checkMilestoneMet(dbMilestone[0]);

  return null;
};

export const getMilestones = async (): Promise<milestonesSelectType[]> => {
  return await selectMilestones();
};

export const deleteMilestone = async (milestoneId: string) => {
  return await db.delete(milestones).where(eq(milestones.id, milestoneId));
}

export const checkMilestoneMet = async (milestone: milestonesSelectType) => {
  if (milestone.isPlayerLevel) {
    const playersResult = await checkMetMilestoneByLevel(milestone, "player");
    for (const result of playersResult) {
      await recordMilestoneMet(milestone.id, result.gameId, result.playedAt, result.playerId, null);
    }
  }

  if (milestone.isTeamLevel) {
    const teamsResult = await checkMetMilestoneByLevel(milestone, "team");
    for (const result of teamsResult) {
      await recordMilestoneMet(milestone.id, result.gameId, result.playedAt, null, result.teamId);
    }
  }

  if (milestone.isTeamPlayerLevel) {
    const teamPlayerResult = await checkMetMilestoneByLevel(milestone, "teamPlayer");
    for (const result of teamPlayerResult) {
      await recordMilestoneMet(milestone.id, result.gameId, result.playedAt, result.playerId, result.teamId);
    }
  }
};

const buildMilestoneMetCheck = (milestone: milestonesSelectType): SQL<number> => {
  if (milestone.measure === 'wins') {
    return sql<number>`SUM(CASE WHEN ${games.isWin} THEN 1 ELSE 0 END)`;
  }

  return sql<number>`SUM(${MEASURE_TO_COLUMN[milestone.measure]})`;
};

const checkMetMilestoneByLevel = async (
  milestone: milestonesSelectType,
  level: MilestoneLevel
) => {
  const metCheck = buildMilestoneMetCheck(milestone);
  const partitionBy = PARTITION_BY[level];

  const runningSum = db
    .$with('runningSum')
    .as(
      db
        .select({
          playerId: gamePlayerStats.playerId,
          teamId: games.teamId,
          gameId: games.id,
          playedAt: games.playedAt,
          teamSortOrder: games.teamSortOrder,
          runningSum: sql<number>`
            ${metCheck} OVER (
              PARTITION BY ${partitionBy}
              ORDER BY ${games.playedAt} ASC NULLS FIRST, ${games.teamSortOrder} ASC, ${games.id} ASC
            )
          `.as('runningSum')
        })
        .from(gamePlayerStats)
        .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
    );

  const distinctColumns = {
    player: [runningSum.playerId],
    team: [runningSum.teamId],
    teamPlayer: [runningSum.teamId, runningSum.playerId],
  }[level];

  return await db
    .with(runningSum)
    .selectDistinctOn(distinctColumns, {
      gameId: runningSum.gameId,
      playerId: runningSum.playerId,
      teamId: runningSum.teamId,
      runningSum: runningSum.runningSum,
      playedAt: runningSum.playedAt,
    })
    .from(runningSum)
    .where(gte(runningSum.runningSum, milestone.threshold))
    .orderBy(
      ...distinctColumns,
      sql`${runningSum.playedAt} ASC NULLS FIRST`,
      asc(runningSum.teamSortOrder),
      asc(runningSum.gameId)
    );
};

const recordMilestoneMet = async (milestoneId: string, gameId: string, metAt: Date | null, playerId: string | null, teamId: string | null) => {
  return await db.insert(milestoneMet).values({
    milestoneId,
    playerId,
    teamId,
    gameId,
    metAt,
  });
};
