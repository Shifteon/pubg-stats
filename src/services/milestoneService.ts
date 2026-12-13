import {
  getPlayerTotals,
  getTeamAverageForMeasure,
  getTeamTotals,
  StatMeasure,
  StatTotals,
} from "@/services/statService";

export type MilestoneMeasure = StatMeasure;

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

export type MilestoneProgress = { threshold: number; isMet: boolean }[];

export type MilestoneMet = { [key in MilestoneMeasure]: MilestoneProgress };

export interface MilestonesMet {
  milestonesMet: MilestoneMet;
  currentStats: StatTotals;
}

function calculateMilestonesMet(
  stats: StatTotals,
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
      const lastThreshold = thresholds[thresholds.length - 1];
      const step = Math.max(1, Math.round(lastThreshold / 2));
      let nextThreshold = lastThreshold + step;

      while (stat >= nextThreshold) {
        milestonesMet[measure].push({ threshold: nextThreshold, isMet: true });
        nextThreshold += step;
      }

      milestonesMet[measure].push({ threshold: nextThreshold, isMet: false });
    }
  }

  return milestonesMet;
}

export async function getTeamMilestonesMet(
  teamId: string,
): Promise<MilestonesMet> {
  const currentStats = await getTeamTotals(teamId);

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
  const currentStats = await getPlayerTotals(playerId, teamId);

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
  return getTeamAverageForMeasure(teamId, measure);
}
