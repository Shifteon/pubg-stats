import { DEFAULT_STROKE_COLOR } from "@/constants";
import { db } from "@/db";
import { gamePlayerStats, games, players } from "@/db/schema";
import { calculateKillStealing } from "@/utils/statHelpers";
import { and, avg, count, eq, sql, sum } from "drizzle-orm";
import { cache } from "react";

export type StatMeasure =
  | "kills"
  | "damage"
  | "assists"
  | "rescues"
  | "recalls"
  | "wins"
  | "gamesPlayed";

export type StatTotals = Record<StatMeasure, number>;

export interface PlayerStatTotals extends StatTotals {
  playerId: string;
  playerName: string;
  playerColor: string;
}

export interface PlayerRunningTotal {
  kills: number;
  damage: number;
  gamesPlayed: number;
}

export interface GameRunningTotals {
  gameId: string;
  playedAt: Date | null;
  teamKills: number;
  teamDamage: number;
  playerTotals: Record<string, PlayerRunningTotal>;
}

export interface GameRunningAverage {
  gameId: string;
  playedAt: Date | null;
  teamAverage: number;
  playerAverages: Record<string, number>;
}

export interface GameRunningWinRate {
  gameId: string;
  playedAt: Date | null;
  winRate: number;
}

export interface GameRunningKillStealing {
  gameId: string;
  playedAt: Date | null;
  playerKillStealing: Record<string, number>;
}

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

function normalizeStatTotals(
  row?: Record<StatMeasure, number | null>,
): StatTotals {
  return {
    kills: row?.kills ?? 0,
    damage: row?.damage ?? 0,
    assists: row?.assists ?? 0,
    rescues: row?.rescues ?? 0,
    recalls: row?.recalls ?? 0,
    wins: row?.wins ?? 0,
    gamesPlayed: row?.gamesPlayed ?? 0,
  };
}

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

export async function getTeamTotals(teamId: string): Promise<StatTotals> {
  const gameTotals = buildGameTotalsCte(teamId);

  const rows = await db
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

  return normalizeStatTotals(rows[0]);
}

export async function getTeamPlayerTotals(
  teamId: string,
): Promise<PlayerStatTotals[]> {
  const rows = await db
    .select({
      playerId: players.id,
      playerName: players.name,
      playerColor: players.color,
      ...STAT_SELECT_FIELDS,
    })
    .from(gamePlayerStats)
    .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
    .innerJoin(players, eq(gamePlayerStats.playerId, players.id))
    .where(eq(games.teamId, teamId))
    .groupBy(players.id, players.name, players.color);

  return rows.map((row) => ({
    playerId: row.playerId,
    playerName: row.playerName,
    playerColor: row.playerColor ?? DEFAULT_STROKE_COLOR,
    ...normalizeStatTotals(row),
  }));
}

export async function getPlayerTotals(
  playerId: string,
  teamId?: string,
): Promise<StatTotals> {
  const whereCondition = teamId
    ? and(eq(gamePlayerStats.playerId, playerId), eq(games.teamId, teamId))
    : eq(gamePlayerStats.playerId, playerId);

  const rows = await db
    .select(STAT_SELECT_FIELDS)
    .from(gamePlayerStats)
    .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
    .where(whereCondition);

  return normalizeStatTotals(rows[0]);
}

export async function getTeamAverageForMeasure(
  teamId: string,
  measure: StatMeasure,
): Promise<number> {
  if (measure === "gamesPlayed") return 1;

  const gameTotals = buildGameTotalsCte(teamId);

  const rows = await db
    .with(gameTotals)
    .select({
      average: avg(gameTotals[measure]).mapWith(Number).as(`avg_${measure}`),
    })
    .from(gameTotals);

  return rows[0]?.average ?? 0;
}

export const getTeamStatsByGame = cache(async (teamId: string) => {
  return db.query.games.findMany({
    where: { teamId },
    columns: { id: true, playedAt: true, isWin: true },
    with: {
      gamePlayerStats: {
        columns: {
          playerId: true,
          kills: true,
          damage: true,
          assists: true,
          rescues: true,
          recalls: true,
        },
      },
    },
    orderBy: (games, { asc, sql }) => [
      sql`${games.playedAt} ASC NULLS FIRST`,
      asc(games.teamSortOrder),
    ],
  });
});

export type TeamGameStats = Awaited<ReturnType<typeof getTeamStatsByGame>>[number];

export async function getRunningTotals(
  teamId: string,
): Promise<GameRunningTotals[]> {
  const teamGames = await getTeamStatsByGame(teamId);
  if (teamGames.length === 0) return [];

  let runningTeamKills = 0;
  let runningTeamDamage = 0;
  const playerRunning = new Map<string, PlayerRunningTotal>();

  return teamGames.map((game) => {
    const playerTotals: Record<string, PlayerRunningTotal> = {};

    for (const row of game.gamePlayerStats) {
      const kills = row.kills ?? 0;
      const damage = row.damage ?? 0;

      runningTeamKills += kills;
      runningTeamDamage += damage;

      const current = playerRunning.get(row.playerId) ?? {
        kills: 0,
        damage: 0,
        gamesPlayed: 0,
      };
      const updated: PlayerRunningTotal = {
        kills: current.kills + kills,
        damage: current.damage + damage,
        gamesPlayed: current.gamesPlayed + 1,
      };
      playerRunning.set(row.playerId, updated);
      playerTotals[row.playerId] = updated;
    }

    return {
      gameId: game.id,
      playedAt: game.playedAt,
      teamKills: runningTeamKills,
      teamDamage: runningTeamDamage,
      playerTotals,
    };
  });
}

async function getRunningAverageStat(
  teamId: string,
  stat: "kills" | "damage",
): Promise<GameRunningAverage[]> {
  const runningTotals = await getRunningTotals(teamId);

  return runningTotals.map((game) => {
    const playerAverages: Record<string, number> = {};
    const entries = Object.entries(game.playerTotals);
    let avgSum = 0;

    for (const [playerId, totals] of entries) {
      const playerAvg = totals[stat] / totals.gamesPlayed;
      playerAverages[playerId] = playerAvg;
      avgSum += playerAvg;
    }

    return {
      gameId: game.gameId,
      playedAt: game.playedAt,
      // Team average is the mean of each player's running average so it stays on the same per-player scale
      teamAverage: entries.length > 0 ? avgSum / entries.length : 0,
      playerAverages,
    };
  });
}

export async function getRunningAverageKills(
  teamId: string,
): Promise<GameRunningAverage[]> {
  return getRunningAverageStat(teamId, "kills");
}

export async function getRunningAverageDamage(
  teamId: string,
): Promise<GameRunningAverage[]> {
  return getRunningAverageStat(teamId, "damage");
}

export async function getRunningWinRate(
  teamId: string,
): Promise<GameRunningWinRate[]> {
  const teamGames = await getTeamStatsByGame(teamId);
  if (teamGames.length === 0) return [];

  let runningWins = 0;

  return teamGames.map((game, index) => {
    if (game.isWin) runningWins += 1;

    return {
      gameId: game.id,
      playedAt: game.playedAt,
      winRate: (runningWins / (index + 1)) * 100,
    };
  });
}

export async function getRunningKillStealing(
  teamId: string,
): Promise<GameRunningKillStealing[]> {
  const runningTotals = await getRunningTotals(teamId);

  return runningTotals.map((game) => {
    const playerKillStealing: Record<string, number> = {};

    for (const [playerId, totals] of Object.entries(game.playerTotals)) {
      playerKillStealing[playerId] = calculateKillStealing(
        totals.kills,
        totals.damage,
        game.teamKills,
        game.teamDamage,
      );
    }

    return {
      gameId: game.gameId,
      playedAt: game.playedAt,
      playerKillStealing,
    };
  });
}
