import { db } from "@/db";
import { gamePlayerStats, games } from "@/db/schema";
import { and, avg, count, eq, sql, sum } from "drizzle-orm";

export type MilestoneMeasure =
  | "kills"
  | "damage"
  | "assists"
  | "rescues"
  | "recalls"
  | "wins"
  | "gamesPlayed";

const MILESTONE_MEASURES: readonly MilestoneMeasure[] = [
  "kills",
  "damage",
  "assists",
  "rescues",
  "recalls",
  "wins",
  "gamesPlayed",
] as const;

const PLAYER_THRESHOLDS = {
  kills: [25, 50, 100, 250, 500, 1_000, 2_500, 5_000, 10_000],
  damage: [5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000],
  assists: [10, 25, 50, 100, 250, 500, 1_000, 2_500],
  rescues: [5, 10, 25, 50, 100, 250, 500],
  recalls: [1, 5, 10, 25, 50, 100, 250],
  wins: [1, 5, 10, 25, 50, 100, 200, 500, 1_000],
  gamesPlayed: [5, 10, 25, 50, 100, 250, 500, 1_000, 2_000, 2_500, 3_000],
};

const TEAM_THRESHOLDS = {
  kills: [50, 100, 250, 500, 1_000, 2_500, 5_000, 10_000, 15_000, 25_000],
  damage: [
    10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_000_000,
    5_000_000,
  ],
  assists: [25, 50, 100, 250, 500, 1_000, 2_500, 5_000],
  rescues: [10, 25, 50, 100, 250, 500, 1_000],
  recalls: [5, 10, 25, 50, 100, 250, 500],
  wins: [1, 5, 10, 25, 50, 100, 200, 500, 1_000],
  gamesPlayed: [5, 10, 25, 50, 100, 250, 500, 1_000],
};

export const MILESTONE_THRESHOLDS: Record<
  "player" | "team" | "teamPlayer",
  Record<MilestoneMeasure, number[]>
> = {
  player: PLAYER_THRESHOLDS,
  team: TEAM_THRESHOLDS,
  teamPlayer: {
    ...PLAYER_THRESHOLDS,
    // no point in showing these since they will be the same as the teams
    wins: [],
    gamesPlayed: [],
  },
} as const;

const STAT_SELECT_FIELDS = {
  kills: sum(gamePlayerStats.kills).mapWith(Number).as("kills"),
  damage: sum(gamePlayerStats.damage).mapWith(Number).as("damage"),
  assists: sum(gamePlayerStats.assists).mapWith(Number).as("assists"),
  rescues: sum(gamePlayerStats.rescues).mapWith(Number).as("rescues"),
  recalls: sum(gamePlayerStats.recalls).mapWith(Number).as("recalls"),
  wins: sql<number>`SUM(CASE WHEN ${games.isWin} THEN 1 ELSE 0 END)`
    .mapWith(Number)
    .as("wins"),
  gamesPlayed: count().as("gamesPlayed"),
};

export type MilestoneProgress = { threshold: number; isMet: boolean }[];

export type MilestoneMet = { [key in MilestoneMeasure]: MilestoneProgress };

export interface MilestonesMet {
  milestonesMet: MilestoneMet;
  // TODO: Why does drizzle return number | null for the stats?
  currentStats: { [key in MilestoneMeasure]: number | null };
}

// TODO: This stat stuff should live in a stat service
function buildGameTotalsCte(teamId: string) {
  return db.$with("gameTotals").as(
    db
      .select({
        ...STAT_SELECT_FIELDS,
        wins: sql<number>`CASE WHEN ${games.isWin} THEN 1 ELSE 0 END`.as(
          "wins",
        ),
      })
      .from(gamePlayerStats)
      .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
      .groupBy(games.id, games.teamId)
      .where(eq(games.teamId, teamId)),
  );
}

async function getTeamStats(teamId: string) {
  const gameTotals = buildGameTotalsCte(teamId);

  return await db
    .with(gameTotals)
    .select({
      kills: sum(gameTotals.kills).mapWith(Number).as("kills"),
      damage: sum(gameTotals.damage).mapWith(Number).as("damage"),
      assists: sum(gameTotals.assists).mapWith(Number).as("assists"),
      rescues: sum(gameTotals.rescues).mapWith(Number).as("rescues"),
      recalls: sum(gameTotals.recalls).mapWith(Number).as("recalls"),
      wins: sum(gameTotals.wins).mapWith(Number).as("wins"),
      gamesPlayed: count().as("gamesPlayed"),
    })
    .from(gameTotals);
}

async function getPlayerStats(playerId: string, teamId?: string) {
  const whereCondition = teamId
    ? and(eq(gamePlayerStats.playerId, playerId), eq(games.teamId, teamId))
    : eq(gamePlayerStats.playerId, playerId);

  return await db
    .select(STAT_SELECT_FIELDS)
    .from(gamePlayerStats)
    .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
    .where(whereCondition);
}

function calculateMilestonesMet(
  stats: {
    kills: number | null;
    damage: number | null;
    assists: number | null;
    rescues: number | null;
    recalls: number | null;
    wins: number | null;
    gamesPlayed: number;
  },
  level: keyof typeof MILESTONE_THRESHOLDS,
): Record<MilestoneMeasure, MilestoneProgress> {
  const milestonesMet: Record<MilestoneMeasure, MilestoneProgress> = {
    kills: [],
    damage: [],
    assists: [],
    rescues: [],
    recalls: [],
    wins: [],
    gamesPlayed: [],
  };
  for (const measure of MILESTONE_MEASURES) {
    const stat = stats[measure as keyof typeof stats];
    const thresholds = MILESTONE_THRESHOLDS[level][measure];
    for (const threshold of thresholds) {
      const isMet = typeof stat === "number" && stat >= threshold;
      milestonesMet[measure].push({ threshold, isMet });
    }

    // if we have passed our predefined list we need to generate new thresholds until we get to one we have not met
    if (typeof stat === "number" && thresholds.length > 0) {
      let nextThreshold = thresholds[thresholds.length - 1] * 2;

      while (stat >= nextThreshold) {
        milestonesMet[measure].push({ threshold: nextThreshold, isMet: true });
        nextThreshold += 1000;
      }

      milestonesMet[measure].push({ threshold: nextThreshold, isMet: false });
    }
  }

  return milestonesMet;
}

export async function getTeamMilestonesMet(
  teamId: string,
): Promise<MilestonesMet> {
  const currentStats = (await getTeamStats(teamId))[0];

  const milestonesMet = calculateMilestonesMet(currentStats, "team");

  return {
    milestonesMet,
    currentStats,
  };
}

export async function getPlayerMilestonesMet(
  playerId: string,
  teamId?: string,
): Promise<MilestonesMet> {
  const currentStats = (await getPlayerStats(playerId, teamId))[0];

  const milestonesMet = calculateMilestonesMet(currentStats, "player");

  return {
    milestonesMet,
    currentStats,
  };
}

export async function getMilestonePaceForTeam(
  teamId: string,
  measure: MilestoneMeasure,
): Promise<number> {
  // Only 1 game is played per game lol
  if (measure === "gamesPlayed") return 1;

  const gameTotals = buildGameTotalsCte(teamId);

  const average = await db
    .with(gameTotals)
    .select({
      [measure]: avg(gameTotals[measure]).mapWith(Number).as(`avg${measure}`),
    })
    .from(gameTotals);

  return average[0][measure] || 0;
}
