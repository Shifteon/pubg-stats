"use client";

import { Card, CardBody, CardHeader } from "@heroui/react";
import PlayerRadarChart from "@/components/PlayerRadarChart";
import { PlayerMetadata } from "@/types";
import type {
  PlayerAverageSummary,
  PlayerStatRanks,
  RankedStatKey,
} from "@/services/statService/types";

interface PlaystyleProfileCardProps {
  player: PlayerMetadata;
  allPlayersAverages: PlayerAverageSummary[];
  ranks: PlayerStatRanks;
}

const METRIC_LABELS: Record<RankedStatKey, string> = {
  kills: "Kills",
  damage: "Damage",
  winRate: "Win Rate",
  assists: "Assists",
  rescues: "Rescues",
  recalls: "Recalls",
};

const METRIC_KEYS: readonly RankedStatKey[] = [
  "kills",
  "damage",
  "winRate",
  "assists",
  "rescues",
  "recalls",
];

interface SquadEdge {
  label: string;
  pctDiff: number;
}

function getSquadEdges(
  playerId: string,
  allPlayersAverages: PlayerAverageSummary[],
): { strongest: SquadEdge | null; lowest: SquadEdge | null } {
  const current = allPlayersAverages.find((p) => p.playerId === playerId);
  if (!current || allPlayersAverages.length < 2) {
    return { strongest: null, lowest: null };
  }

  const diffs: SquadEdge[] = [];
  for (const key of METRIC_KEYS) {
    const squadAvg =
      allPlayersAverages.reduce((sum, p) => sum + p[key], 0) /
      allPlayersAverages.length;
    if (squadAvg <= 0) continue;

    const pctDiff = ((current[key] - squadAvg) / squadAvg) * 100;
    diffs.push({ label: METRIC_LABELS[key], pctDiff });
  }

  if (diffs.length === 0) {
    return { strongest: null, lowest: null };
  }

  const sorted = [...diffs].sort((a, b) => b.pctDiff - a.pctDiff);
  return {
    strongest: sorted[0],
    lowest: sorted[sorted.length - 1],
  };
}

function formatPctDiff(pct: number): string {
  const rounded = Math.round(pct);
  return `${rounded >= 0 ? "+" : ""}${rounded}% vs squad avg`;
}

export default function PlaystyleProfileCard({
  player,
  allPlayersAverages,
  ranks,
}: PlaystyleProfileCardProps) {
  const { strongest, lowest } = getSquadEdges(player.id, allPlayersAverages);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col items-start pb-0">
        <span className="text-medium font-semibold">Playstyle Profile</span>
        <span className="text-tiny text-default-400">
          Per-game averages vs. group max &amp; squad baseline
        </span>
      </CardHeader>
      <CardBody className="flex flex-col justify-between gap-4">
        <PlayerRadarChart
          player={player}
          allPlayersAverages={allPlayersAverages}
          ranks={ranks}
        />

        {strongest && lowest && (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col p-3 rounded-lg bg-default-100/50">
              <span className="text-tiny text-default-400 uppercase font-semibold tracking-wider">
                Strongest Edge
              </span>
              <span className="text-small font-bold mt-0.5">
                {strongest.label}
              </span>
              <span
                className={`text-tiny font-medium ${
                  strongest.pctDiff >= 0 ? "text-success" : "text-danger"
                }`}
              >
                {formatPctDiff(strongest.pctDiff)}
              </span>
            </div>

            <div className="flex flex-col p-3 rounded-lg bg-default-100/50">
              <span className="text-tiny text-default-400 uppercase font-semibold tracking-wider">
                Room to Grow
              </span>
              <span className="text-small font-bold mt-0.5">
                {lowest.label}
              </span>
              <span
                className={`text-tiny font-medium ${
                  lowest.pctDiff >= 0 ? "text-success" : "text-danger"
                }`}
              >
                {formatPctDiff(lowest.pctDiff)}
              </span>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
