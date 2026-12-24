import { db } from "@/db";
import { gamePlayerStats, games, teams } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { Game, gameSchema } from "@/types";
import { and, asc, desc, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";

export interface PlayerGameEntry {
  gameId: string;
  teamId: string;
  teamName: string;
  isWin: boolean;
  matchType: "duo" | "squad";
  playedAt: Date | null;
  kills: number;
  damage: number;
  assists: number;
  rescues: number;
  recalls: number;
}

/**
 * Fetches a player's full game history ordered chronologically (oldest to newest).
 */
export const getPlayerGameHistory = cache(
  async (playerId: string): Promise<PlayerGameEntry[]> => {
    const rows = await db
      .select({
        gameId: games.id,
        teamId: games.teamId,
        teamName: teams.name,
        isWin: games.isWin,
        matchType: games.matchType,
        playedAt: games.playedAt,
        kills: gamePlayerStats.kills,
        damage: gamePlayerStats.damage,
        assists: gamePlayerStats.assists,
        rescues: gamePlayerStats.rescues,
        recalls: gamePlayerStats.recalls,
      })
      .from(gamePlayerStats)
      .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
      .innerJoin(teams, eq(games.teamId, teams.id))
      .where(eq(gamePlayerStats.playerId, playerId))
      .orderBy(
        sql`${games.playedAt} ASC NULLS FIRST`,
        asc(games.teamSortOrder),
      );

    return rows.map((row) => ({
      gameId: row.gameId,
      teamId: row.teamId,
      teamName: row.teamName,
      isWin: row.isWin ?? false,
      matchType: row.matchType === "duo" ? "duo" : "squad",
      playedAt: row.playedAt,
      kills: row.kills ?? 0,
      damage: row.damage ?? 0,
      assists: row.assists ?? 0,
      rescues: row.rescues ?? 0,
      recalls: row.recalls ?? 0,
    }));
  },
);

/**
 * Fetches a single game with all player stats by game ID.
 */
export async function getGameById(
  gameId: string,
  gameNumber = 1,
): Promise<Game | null> {
  const game = await db.query.games.findFirst({
    where: { id: gameId },
    columns: {
      id: true,
      teamId: true,
      isWin: true,
      matchType: true,
      playedAt: true,
    },
    with: {
      gamePlayerStats: {
        columns: {
          playerId: true,
          kills: true,
          assists: true,
          damage: true,
          rescues: true,
          recalls: true,
        },
        with: {
          player: {
            columns: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!game) return null;

  return {
    id: game.id,
    teamId: game.teamId,
    gameNumber,
    isWin: game.isWin ?? false,
    matchType: game.matchType === "duo" ? "duo" : "squad",
    playedAt: game.playedAt ?? undefined,
    stats: game.gamePlayerStats.map((stat) => ({
      playerId: stat.playerId,
      playerName: stat.player?.name ?? "Unknown",
      kills: stat.kills ?? 0,
      assists: stat.assists ?? 0,
      damage: stat.damage ?? 0,
      rescues: stat.rescues ?? 0,
      recalls: stat.recalls ?? 0,
    })),
  };
}

/**
 * Returns distinct PT calendar dates ("YYYY-MM-DD") where the player has played, ordered newest first.
 */
export const getPlayerSessionDates = cache(
  async (playerId: string): Promise<string[]> => {
    const sessionDayExpr = sql<string>`TO_CHAR((${games.playedAt} AT TIME ZONE 'America/Los_Angeles'), 'YYYY-MM-DD')`;
    const rows = await db
      .selectDistinct({ sessionDate: sessionDayExpr })
      .from(gamePlayerStats)
      .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
      .where(
        and(
          eq(gamePlayerStats.playerId, playerId),
          isNotNull(games.playedAt),
        ),
      )
      .orderBy(desc(sessionDayExpr));

    return rows.map((r) => r.sessionDate);
  },
);

/**
 * Fetches full Game objects (including all teammates' stats and teamName) for games
 * the player participated in within [startDate, endDate], ordered newest first.
 */
export const getPlayerGamesInRange = cache(
  async (
    playerId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Game[]> => {
    const matchingRows = await db
      .select({ gameId: games.id })
      .from(gamePlayerStats)
      .innerJoin(games, eq(gamePlayerStats.gameId, games.id))
      .where(
        and(
          eq(gamePlayerStats.playerId, playerId),
          gte(games.playedAt, startDate),
          lte(games.playedAt, endDate),
        ),
      );

    if (matchingRows.length === 0) return [];

    const gameIds = matchingRows.map((r) => r.gameId);

    const fetchedGames = await db.query.games.findMany({
      where: { id: { in: gameIds } },
      columns: {
        id: true,
        teamId: true,
        isWin: true,
        matchType: true,
        playedAt: true,
        teamSortOrder: true,
      },
      with: {
        gamePlayerStats: {
          columns: {
            playerId: true,
            kills: true,
            assists: true,
            damage: true,
            rescues: true,
            recalls: true,
          },
          with: {
            player: {
              columns: {
                name: true,
              },
            },
          },
        },
      },
    });

    const teamIds = Array.from(new Set(fetchedGames.map((g) => g.teamId)));
    const teamRows =
      teamIds.length > 0
        ? await db
            .select({ id: teams.id, name: teams.name })
            .from(teams)
            .where(inArray(teams.id, teamIds))
        : [];
    const teamNameMap = new Map(teamRows.map((t) => [t.id, t.name]));

    const sorted = [...fetchedGames].sort((a, b) => {
      const timeA = a.playedAt ? a.playedAt.getTime() : 0;
      const timeB = b.playedAt ? b.playedAt.getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
      return (b.teamSortOrder ?? 0) - (a.teamSortOrder ?? 0);
    });

    return sorted.map((game, index) => ({
      id: game.id,
      teamId: game.teamId,
      teamName: teamNameMap.get(game.teamId),
      gameNumber: sorted.length - index,
      isWin: game.isWin ?? false,
      matchType: game.matchType === "duo" ? "duo" : "squad",
      playedAt: game.playedAt ?? undefined,
      stats: game.gamePlayerStats.map((stat) => ({
        playerId: stat.playerId,
        playerName: stat.player?.name ?? "Unknown",
        kills: stat.kills ?? 0,
        assists: stat.assists ?? 0,
        damage: stat.damage ?? 0,
        rescues: stat.rescues ?? 0,
        recalls: stat.recalls ?? 0,
      })),
    }));
  },
);

interface RawPlayer {
  name: string;
}

interface RawGamePlayerStat {
  player_id: string;
  game_id?: string;
  kills: number | null;
  assists: number | null;
  damage: number | null;
  rescues: number | null;
  recalls: number | null;
  players: RawPlayer | RawPlayer[] | null;
}

interface RawGame {
  id: string;
  team_id: string;
  team_sort_order: number;
  is_win: boolean | null;
  match_type: string;
  created_at: string;
  played_at: string | null;
  game_player_stats: RawGamePlayerStat[] | null;
}

export class GameService {
  async getGamesForPlayer(playerId: string, matchType: string): Promise<Game[]> {
    const supabase = await createClient();

    const { data: pgData, error: pgError } = await supabase
      .from("game_player_stats")
      .select("game_id")
      .eq("player_id", playerId);

    if (pgError) {
      throw new Error("Failed to fetch player games: " + pgError.message);
    }

    if (!pgData || pgData.length === 0) {
      return [];
    }

    const gameIds = pgData.map(pg => pg.game_id);
    const CHUNK_SIZE = 100;
    const allGames: RawGame[] = [];

    for (let i = 0; i < gameIds.length; i += CHUNK_SIZE) {
      const chunkIds = gameIds.slice(i, i + CHUNK_SIZE);
      const { data: gamesChunk, error: gamesError } = await supabase
        .from("games")
        .select(`
          id,
          team_id,
          team_sort_order,
          is_win,
          match_type,
          created_at,
          played_at,
          game_player_stats (
            player_id,
            kills,
            assists,
            damage,
            rescues,
            recalls,
            players (
              name
            )
          )
        `)
        .in("id", chunkIds)
        .eq("match_type", matchType);

      if (gamesError) {
        throw new Error("Failed to fetch game details: " + gamesError.message);
      }

      if (gamesChunk) {
        allGames.push(...(gamesChunk as unknown as RawGame[]));
      }
    }

    allGames.sort((a, b) => {
      if (a.played_at && b.played_at) {
        return new Date(b.played_at).getTime() - new Date(a.played_at).getTime();
      }
      if (a.played_at && !b.played_at) return -1;
      if (!a.played_at && b.played_at) return 1;
      return b.team_sort_order - a.team_sort_order;
    });

    const totalGames = allGames.length;
    const games: Game[] = allGames.map((game, index) => {
      return {
        id: game.id,
        teamId: game.team_id,
        gameNumber: totalGames - index,
        isWin: game.is_win ?? false,
        matchType: game.match_type as "duo" | "squad",
        playedAt: game.played_at ? new Date(game.played_at) : undefined,
        stats: (game.game_player_stats || []).map(stat => {
          let playerName = "Unknown";
          if (stat.players) {
            if (Array.isArray(stat.players)) {
              playerName = stat.players[0]?.name || "Unknown";
            } else {
              playerName = stat.players.name || "Unknown";
            }
          }
          return {
            playerId: stat.player_id,
            playerName: playerName,
            kills: stat.kills || 0,
            assists: stat.assists || 0,
            damage: stat.damage || 0,
            rescues: stat.rescues || 0,
            recalls: stat.recalls || 0,
          };
        }),
      };
    });

    return z.array(gameSchema).parse(games);
  }

  async getGamesForTeam(teamId: string, startDate?: string | null, endDate?: string | null): Promise<Game[]> {
    const supabase = await createClient();

    let query = supabase
      .from("games")
      .select(`
        id,
        team_id,
        team_sort_order,
        is_win,
        match_type,
        played_at,
        created_at,
        game_player_stats (
          player_id,
          kills,
          assists,
          damage,
          rescues,
          recalls,
          players (
            name
          )
        )
      `)
      .eq("team_id", teamId);

    if (startDate) {
      query = query.gte("played_at", startDate);
    }
    
    if (endDate) {
      query = query.lte("played_at", endDate);
    }

    const { data: gamesData, error: gamesError } = await query
      .order("played_at", { ascending: true, nullsFirst: true })
      .order("team_sort_order", { ascending: true });

    if (gamesError) {
      throw new Error("Failed to fetch games: " + gamesError.message);
    }

    if (!gamesData) {
      return [];
    }

    const games: Game[] = (gamesData as unknown as RawGame[]).map((game, index) => {
      return {
        id: game.id,
        teamId: game.team_id,
        gameNumber: index + 1,
        isWin: game.is_win ?? false,
        matchType: game.match_type as "duo" | "squad",
        playedAt: game.played_at ? new Date(game.played_at) : undefined,
        stats: (game.game_player_stats || [])
          .map(stat => {
            let playerName = "Unknown";
            if (stat.players) {
              if (Array.isArray(stat.players)) {
                playerName = stat.players[0]?.name || "Unknown";
              } else {
                playerName = stat.players.name || "Unknown";
              }
            }
            return {
              playerId: stat.player_id,
              playerName: playerName,
              kills: stat.kills || 0,
              assists: stat.assists || 0,
              damage: stat.damage || 0,
              rescues: stat.rescues || 0,
              recalls: stat.recalls || 0,
            };
          })
          .sort((a, b) => a.playerName.localeCompare(b.playerName)),
      };
    });

    return z.array(gameSchema).parse(games);
  }

  async updateGame(gameId: string, payload: {
    isWin: boolean,
    matchType: "duo" | "squad",
    playedAt: Date,
    stats: {
      playerId: string,
      kills: number,
      assists: number,
      damage: number,
      rescues: number,
      recalls: number,
    }[]
  }): Promise<{ success: boolean, id: string }> {
    const supabase = await createClient();

    const updateData = {
      is_win: payload.isWin,
      match_type: payload.matchType,
      played_at: payload.playedAt.toISOString(),
    };

    const { error: gameError } = await supabase
      .from("games")
      .update(updateData)
      .eq("id", gameId);

    if (gameError) {
      throw new Error("Failed to update game: " + gameError.message);
    }

    if (payload.stats && payload.stats.length > 0) {
      const updatePromises = payload.stats.map(stat =>
        supabase
          .from("game_player_stats")
          .update({
            kills: stat.kills,
            assists: stat.assists,
            damage: stat.damage,
            rescues: stat.rescues,
            recalls: stat.recalls,
          })
          .eq("game_id", gameId)
          .eq("player_id", stat.playerId)
      );

      const results = await Promise.all(updatePromises);
      const errorResult = results.find(r => r.error);
      
      if (errorResult) {
        throw new Error("Failed to update player stats: " + errorResult.error?.message);
      }
    }

    return { success: true, id: gameId };
  }

  async deleteGame(gameId: string): Promise<{ success: boolean, id: string }> {
    const supabase = await createClient();

    const { error: gameError } = await supabase
      .from("games")
      .delete()
      .eq("id", gameId);

    if (gameError) {
      throw new Error("Failed to delete game: " + gameError.message);
    }

    return { success: true, id: gameId };
  }
}
