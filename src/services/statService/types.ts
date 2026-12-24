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

export interface RadarStatValues {
  kills: number;
  damage: number;
  winRate: number;
  assists: number;
  rescues: number;
  recalls: number;
}

export interface PlayerAverageSummary extends RadarStatValues {
  playerId: string;
  playerName: string;
  playerColor: string;
  gamesPlayed: number;
}

export type RankedStatKey = keyof RadarStatValues;
export type TotalRankKey = "kills" | "damage" | "assists" | "rescues" | "recalls";

export interface PlayerStatRanks {
  averages: Record<RankedStatKey, number>;
  totals: Record<TotalRankKey, number>;
  totalPlayers: number;
}

export interface PlayerWinStreaks {
  currentStreak: number;
  bestWinStreak: number;
}

export interface RecentGameResult {
  gameId: string;
  isWin: boolean;
  playedAt: Date | null;
  teamName: string;
  kills: number;
  damage: number;
}

export interface RecentStatTrend {
  recentAvg: number;
  careerAvg: number;
  delta: number;
}

export interface PlayerRecentForm {
  recentGames: RecentGameResult[];
  wins: number;
  losses: number;
  trends: {
    kills: RecentStatTrend;
    damage: RecentStatTrend;
    assists: RecentStatTrend;
  };
}

export interface PersonalBestEntry {
  value: number;
  gameId: string;
  matchType: "duo" | "squad";
  playedAt: Date | null;
  teamName: string;
}

export type PersonalBestKey = TotalRankKey;
export type PlayerPersonalBests = Record<PersonalBestKey, PersonalBestEntry | null>;

export interface PlayerRunningAverage {
  gameId: string;
  playedAt: Date | null;
  runningAverage: number;
  rollingAverage: number;
}

export interface PlayerKillStealStat {
  playerId: string;
  playerName: string;
  ksPercentage: number;
}
