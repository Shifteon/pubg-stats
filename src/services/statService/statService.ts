import { DEFAULT_STROKE_COLOR } from "@/constants";
import { db } from "@/db";
import { gamePlayerStats, games, players, teams } from "@/db/schema";
import { getPlayerGameHistory } from "@/services/gameService";
import { Game, PlayerTeamStats } from "@/types";
import { calculateKillStealing } from "@/utils/statHelpers";
import { and, avg, count, eq, sql, sum } from "drizzle-orm";
import { cache } from "react";
import {
  GameRunningAverage,
  GameRunningKillStealing,
  GameRunningTotals,
  GameRunningWinRate,
  PersonalBestEntry,
  PlayerAverageSummary,
  PlayerKillStealStat,
  PlayerPersonalBests,
  PlayerRecentForm,
  PlayerRunningAverage,
  PlayerRunningTotal,
  PlayerStatRanks,
  PlayerStatTotals,
  PlayerWinStreaks,
  RankedStatKey,
  RecentGameResult,
  RecentStatTrend,
  StatMeasure,
  StatTotals,
  TotalRankKey,
} from "./types";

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

const RANKED_AVERAGE_KEYS: readonly RankedStatKey[] = [
  "kills",
  "damage",
  "winRate",
  "assists",
  "rescues",
  "recalls",
];

const TOTAL_RANK_KEYS: readonly TotalRankKey[] = [
  "kills",
  "damage",
  "assists",
  "rescues",
  "recalls",
];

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

function computeRank<T>(
  items: T[],
  target: T | undefined,
  getValue: (item: T) => number,
): number {
  if (!target) return items.length;
  const targetVal = getValue(target);
  return 1 + items.filter((item) => getValue(item) > targetVal).length;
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

export const getPlayerTotals = cache(
  async (playerId: string, teamId?: string): Promise<StatTotals> => {
    const whereCondition = teamId
      ? and(eq(gamePlayerStats.playerId, playerId), eq(games.teamId, teamId))
      : eq(gamePlayerStats.playerId, playerId);

    const rows = await db
      .select(STAT_SELECT_FIELDS)
      .from(gamePlayerStats)
      .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
      .where(whereCondition);

    return normalizeStatTotals(rows[0]);
  },
);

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

/**
 * Fetches career totals for every player in a single grouped query.
 */
export const getAllPlayersTotals = cache(
  async (): Promise<PlayerStatTotals[]> => {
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
      .groupBy(players.id, players.name, players.color);

    return rows.map((row) => ({
      playerId: row.playerId,
      playerName: row.playerName,
      playerColor: row.playerColor ?? DEFAULT_STROKE_COLOR,
      ...normalizeStatTotals(row),
    }));
  },
);

/**
 * Computes per-game averages and win rate for every player.
 */
export async function getAllPlayersAverages(): Promise<PlayerAverageSummary[]> {
  const allTotals = await getAllPlayersTotals();

  return allTotals.map((p) => {
    const gp = p.gamesPlayed;
    return {
      playerId: p.playerId,
      playerName: p.playerName,
      playerColor: p.playerColor,
      gamesPlayed: gp,
      kills: gp > 0 ? p.kills / gp : 0,
      damage: gp > 0 ? p.damage / gp : 0,
      winRate: gp > 0 ? (p.wins / gp) * 100 : 0,
      assists: gp > 0 ? p.assists / gp : 0,
      rescues: gp > 0 ? p.rescues / gp : 0,
      recalls: gp > 0 ? p.recalls / gp : 0,
    };
  });
}

/**
 * Computes a player's 1-based group rank for both per-game averages and career totals.
 */
export async function getPlayerStatRanks(
  playerId: string,
): Promise<PlayerStatRanks> {
  const [allTotals, allAverages] = await Promise.all([
    getAllPlayersTotals(),
    getAllPlayersAverages(),
  ]);

  const targetTotal = allTotals.find((p) => p.playerId === playerId);
  const targetAvg = allAverages.find((p) => p.playerId === playerId);

  const averages = {} as Record<RankedStatKey, number>;
  for (const key of RANKED_AVERAGE_KEYS) {
    averages[key] = computeRank(allAverages, targetAvg, (item) => item[key]);
  }

  const totals = {} as Record<TotalRankKey, number>;
  for (const key of TOTAL_RANK_KEYS) {
    totals[key] = computeRank(allTotals, targetTotal, (item) => item[key]);
  }

  return {
    averages,
    totals,
    totalPlayers: allTotals.length,
  };
}

/**
 * Computes a player's current and all-time best win streaks from chronological history.
 */
export async function getPlayerWinStreaks(
  playerId: string,
): Promise<PlayerWinStreaks> {
  const history = await getPlayerGameHistory(playerId);
  let bestWinStreak = 0;
  let running = 0;

  for (const game of history) {
    if (game.isWin) {
      running += 1;
      if (running > bestWinStreak) bestWinStreak = running;
    } else {
      running = 0;
    }
  }

  return {
    currentStreak: running,
    bestWinStreak,
  };
}

/**
 * Computes a player's recent W/L form and recent-vs-career average deltas.
 */
export async function getPlayerRecentForm(
  playerId: string,
  formCount = 10,
  avgCount = 5,
): Promise<PlayerRecentForm> {
  const [history, careerTotals] = await Promise.all([
    getPlayerGameHistory(playerId),
    getPlayerTotals(playerId),
  ]);

  const recentSlice = history.slice(-formCount);
  const wins = recentSlice.filter((g) => g.isWin).length;
  const recentGames: RecentGameResult[] = recentSlice.map((g) => ({
    gameId: g.gameId,
    isWin: g.isWin,
    playedAt: g.playedAt,
    teamName: g.teamName,
    kills: g.kills,
    damage: g.damage,
  }));

  const avgSlice = history.slice(-avgCount);
  const buildTrend = (stat: "kills" | "damage" | "assists"): RecentStatTrend => {
    const careerAvg =
      careerTotals.gamesPlayed > 0
        ? careerTotals[stat] / careerTotals.gamesPlayed
        : 0;
    const recentAvg =
      avgSlice.length > 0
        ? avgSlice.reduce((sumVal, g) => sumVal + g[stat], 0) / avgSlice.length
        : 0;

    return {
      recentAvg,
      careerAvg,
      delta: recentAvg - careerAvg,
    };
  };

  return {
    recentGames,
    wins,
    losses: recentGames.length - wins,
    trends: {
      kills: buildTrend("kills"),
      damage: buildTrend("damage"),
      assists: buildTrend("assists"),
    },
  };
}

/**
 * Finds single-game personal bests for a player with game context.
 */
export async function getPlayerPersonalBests(
  playerId: string,
): Promise<PlayerPersonalBests> {
  const history = await getPlayerGameHistory(playerId);

  const bests: PlayerPersonalBests = {
    kills: null,
    damage: null,
    assists: null,
    rescues: null,
    recalls: null,
  };

  for (const game of history) {
    for (const key of TOTAL_RANK_KEYS) {
      const current: PersonalBestEntry | null = bests[key];
      const value = game[key];
      if (!current || value >= current.value) {
        bests[key] = {
          value,
          gameId: game.gameId,
          matchType: game.matchType,
          playedAt: game.playedAt,
          teamName: game.teamName,
        };
      }
    }
  }

  return bests;
}

/**
 * Fetches per-team performance breakdown for a player.
 */
export const getPlayerTeamStats = cache(
  async (playerId: string): Promise<PlayerTeamStats[]> => {
    const rows = await db
      .select({
        teamId: teams.id,
        teamName: teams.name,
        ...STAT_SELECT_FIELDS,
      })
      .from(gamePlayerStats)
      .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
      .innerJoin(teams, eq(games.teamId, teams.id))
      .where(eq(gamePlayerStats.playerId, playerId))
      .groupBy(teams.id, teams.name);

    return rows.map((row) => {
      const totals = normalizeStatTotals(row);
      const gp = totals.gamesPlayed;
      return {
        teamId: row.teamId,
        teamName: row.teamName,
        gamesPlayed: gp,
        wins: totals.wins,
        losses: gp - totals.wins,
        winRate: gp > 0 ? (totals.wins / gp) * 100 : 0,
        averageKills: gp > 0 ? totals.kills / gp : 0,
        averageDamage: gp > 0 ? totals.damage / gp : 0,
      };
    });
  },
);

/**
 * Computes a player's cumulative win rate across their chronological game history.
 */
export async function getPlayerRunningWinRate(
  playerId: string,
): Promise<GameRunningWinRate[]> {
  const history = await getPlayerGameHistory(playerId);
  if (history.length === 0) return [];

  let runningWins = 0;

  return history.map((game, index) => {
    if (game.isWin) runningWins += 1;

    return {
      gameId: game.gameId,
      playedAt: game.playedAt,
      winRate: (runningWins / (index + 1)) * 100,
    };
  });
}

async function getPlayerRunningAverageStat(
  playerId: string,
  stat: "kills" | "damage",
  rollingWindow = 25,
): Promise<PlayerRunningAverage[]> {
  const history = await getPlayerGameHistory(playerId);
  if (history.length === 0) return [];

  let runningTotal = 0;
  let windowTotal = 0;

  return history.map((game, index) => {
    const val = game[stat];
    runningTotal += val;
    windowTotal += val;

    if (index >= rollingWindow) {
      windowTotal -= history[index - rollingWindow][stat];
    }

    const windowSize = Math.min(index + 1, rollingWindow);

    return {
      gameId: game.gameId,
      playedAt: game.playedAt,
      runningAverage: runningTotal / (index + 1),
      rollingAverage: windowTotal / windowSize,
    };
  });
}

/**
 * Computes a player's running average kills per game across their career.
 */
export async function getPlayerRunningAverageKills(
  playerId: string,
): Promise<PlayerRunningAverage[]> {
  return getPlayerRunningAverageStat(playerId, "kills");
}

/**
 * Computes a player's running average damage per game across their career.
 */
export async function getPlayerRunningAverageDamage(
  playerId: string,
): Promise<PlayerRunningAverage[]> {
  return getPlayerRunningAverageStat(playerId, "damage");
}

/**
 * Computes kill stealing percentage for each player across a set of games.
 * Uses (playerKills / teamKills - playerDamage / teamDamage) * 100, sorted descending.
 */
export function getKillStealingStats(gameList: Game[]): PlayerKillStealStat[] {
  let totalKills = 0;
  let totalDamage = 0;
  const byPlayer = new Map<
    string,
    { playerName: string; kills: number; damage: number }
  >();

  for (const game of gameList) {
    for (const stat of game.stats) {
      totalKills += stat.kills;
      totalDamage += stat.damage;
      const existing = byPlayer.get(stat.playerId);
      if (existing) {
        existing.kills += stat.kills;
        existing.damage += stat.damage;
      } else {
        byPlayer.set(stat.playerId, {
          playerName: stat.playerName,
          kills: stat.kills,
          damage: stat.damage,
        });
      }
    }
  }

  return Array.from(byPlayer.entries())
    .map(([playerId, totals]) => ({
      playerId,
      playerName: totals.playerName,
      ksPercentage: calculateKillStealing(
        totals.kills,
        totals.damage,
        totalKills,
        totalDamage,
      ),
    }))
    .sort((a, b) => b.ksPercentage - a.ksPercentage);
}
