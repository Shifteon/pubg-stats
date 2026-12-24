import { Game } from "@/types";
import { PlayerKillStealStat } from "@/services/statService/types";

export interface PeriodTrends {
  avgKills: number;
  avgDamage: number;
  avgAssists: number;
  avgRescues: number;
  avgRecalls: number;
  winRate: number;
  gamesPlayed: number;
  wins: number;
}

export interface SquadLeaderboardRow {
  playerId: string;
  playerName: string;
  games: number;
  kills: number;
  damage: number;
  assists: number;
  rescues: number;
  recalls: number;
  isCurrentPlayer: boolean;
}

export interface PeriodTeamSummary {
  teamId: string;
  teamName: string;
  games: number;
  wins: number;
  winRate: number;
}

export interface SessionHighlight {
  playerId: string;
  playerName: string;
  valueLabel: string;
}

export interface SessionHighlights {
  damageLeader: SessionHighlight | null;
  killLeader: SessionHighlight | null;
  medicLeader: SessionHighlight | null;
  killStealer: SessionHighlight | null;
}

export function computePeriodTrends(games: Game[], playerId: string): PeriodTrends {
  let kills = 0;
  let damage = 0;
  let assists = 0;
  let rescues = 0;
  let recalls = 0;
  let wins = 0;
  let gamesPlayed = 0;

  for (const game of games) {
    const stat = game.stats.find((s) => s.playerId === playerId);
    if (!stat) continue;
    kills += stat.kills;
    damage += stat.damage;
    assists += stat.assists;
    rescues += stat.rescues;
    recalls += stat.recalls;
    if (game.isWin) wins += 1;
    gamesPlayed += 1;
  }

  return {
    avgKills: gamesPlayed > 0 ? kills / gamesPlayed : 0,
    avgDamage: gamesPlayed > 0 ? damage / gamesPlayed : 0,
    avgAssists: gamesPlayed > 0 ? assists / gamesPlayed : 0,
    avgRescues: gamesPlayed > 0 ? rescues / gamesPlayed : 0,
    avgRecalls: gamesPlayed > 0 ? recalls / gamesPlayed : 0,
    winRate: gamesPlayed > 0 ? (wins / gamesPlayed) * 100 : 0,
    gamesPlayed,
    wins,
  };
}

export function computeSquadLeaderboard(
  games: Game[],
  currentPlayerId: string,
): SquadLeaderboardRow[] {
  const byPlayer = new Map<string, SquadLeaderboardRow>();

  for (const game of games) {
    for (const stat of game.stats) {
      const existing = byPlayer.get(stat.playerId);
      if (existing) {
        existing.games += 1;
        existing.kills += stat.kills;
        existing.damage += stat.damage;
        existing.assists += stat.assists;
        existing.rescues += stat.rescues;
        existing.recalls += stat.recalls;
      } else {
        byPlayer.set(stat.playerId, {
          playerId: stat.playerId,
          playerName: stat.playerName,
          games: 1,
          kills: stat.kills,
          damage: stat.damage,
          assists: stat.assists,
          rescues: stat.rescues,
          recalls: stat.recalls,
          isCurrentPlayer: stat.playerId === currentPlayerId,
        });
      }
    }
  }

  return Array.from(byPlayer.values()).sort((a, b) => {
    const avgDmgA = a.games > 0 ? a.damage / a.games : 0;
    const avgDmgB = b.games > 0 ? b.damage / b.games : 0;
    return avgDmgB - avgDmgA;
  });
}

export function computeTeamsInPeriod(games: Game[]): PeriodTeamSummary[] {
  const byTeam = new Map<string, { teamName: string; games: number; wins: number }>();

  for (const game of games) {
    const existing = byTeam.get(game.teamId);
    if (existing) {
      existing.games += 1;
      if (game.isWin) existing.wins += 1;
    } else {
      byTeam.set(game.teamId, {
        teamName: game.teamName || "Unknown Team",
        games: 1,
        wins: game.isWin ? 1 : 0,
      });
    }
  }

  return Array.from(byTeam.entries())
    .map(([teamId, data]) => ({
      teamId,
      teamName: data.teamName,
      games: data.games,
      wins: data.wins,
      winRate: data.games > 0 ? Math.round((data.wins / data.games) * 100) : 0,
    }))
    .sort((a, b) => b.games - a.games);
}

export function computeSessionHighlights(
  games: Game[],
  killStealStats: PlayerKillStealStat[],
  currentPlayerId: string,
): SessionHighlights {
  const rows = computeSquadLeaderboard(games, currentPlayerId);
  if (rows.length === 0) {
    return {
      damageLeader: null,
      killLeader: null,
      medicLeader: null,
      killStealer: null,
    };
  }

  const byAvgDamage = [...rows].sort(
    (a, b) => b.damage / b.games - a.damage / a.games,
  )[0];
  const byAvgKills = [...rows].sort(
    (a, b) => b.kills / b.games - a.kills / a.games,
  )[0];
  const byAvgMedic = [...rows].sort(
    (a, b) => (b.rescues + b.recalls) / b.games - (a.rescues + a.recalls) / a.games,
  )[0];
  const topKs = killStealStats[0];

  return {
    damageLeader: byAvgDamage
      ? {
          playerId: byAvgDamage.playerId,
          playerName: byAvgDamage.playerName,
          valueLabel: `${Math.round(byAvgDamage.damage / byAvgDamage.games).toLocaleString()} DMG/gm`,
        }
      : null,
    killLeader: byAvgKills
      ? {
          playerId: byAvgKills.playerId,
          playerName: byAvgKills.playerName,
          valueLabel: `${(byAvgKills.kills / byAvgKills.games).toFixed(1)} K/gm`,
        }
      : null,
    medicLeader: byAvgMedic
      ? {
          playerId: byAvgMedic.playerId,
          playerName: byAvgMedic.playerName,
          valueLabel: `${(byAvgMedic.rescues / byAvgMedic.games).toFixed(1)} Rev · ${(byAvgMedic.recalls / byAvgMedic.games).toFixed(1)} Rec/gm`,
        }
      : null,
    killStealer: topKs
      ? {
          playerId: topKs.playerId,
          playerName: topKs.playerName,
          valueLabel: `${topKs.ksPercentage > 0 ? "+" : ""}${topKs.ksPercentage.toFixed(1)}% KS`,
        }
      : null,
  };
}
