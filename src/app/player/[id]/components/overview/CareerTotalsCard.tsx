"use client";

import { Card, CardBody, CardHeader, Chip, Tooltip } from "@heroui/react";
import { capitalize } from "@/utils/stringUtils";
import type {
  PlayerStatRanks,
  PlayerStatTotals,
  StatTotals,
  TotalRankKey,
} from "@/services/statService/types";

interface CareerTotalsCardProps {
  totals: StatTotals;
  ranks: PlayerStatRanks;
  allPlayersTotals: PlayerStatTotals[];
  currentPlayerId: string;
}

const TOTAL_ROWS: { key: TotalRankKey; label: string }[] = [
  { key: "kills", label: "Total Kills" },
  { key: "damage", label: "Total Damage" },
  { key: "assists", label: "Total Assists" },
  { key: "rescues", label: "Total Rescues" },
  { key: "recalls", label: "Total Recalls" },
];

export default function CareerTotalsCard({
  totals,
  ranks,
  allPlayersTotals,
  currentPlayerId,
}: CareerTotalsCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex items-center justify-between pb-2">
        <span className="text-medium font-semibold">Career Totals</span>
        <span className="text-tiny text-default-400">
          {totals.gamesPlayed.toLocaleString()} Games
        </span>
      </CardHeader>
      <CardBody className="flex flex-col justify-between gap-2 pt-1">
        {TOTAL_ROWS.map((row) => {
          const rank = ranks.totals[row.key];
          const leaderboard = [...allPlayersTotals].sort(
            (a, b) => b[row.key] - a[row.key],
          );
          const leader = leaderboard[0];

          return (
            <div
              key={row.key}
              className="flex items-center justify-between py-1.5 border-b border-default-100 last:border-b-0"
            >
              <div className="flex flex-col">
                <span className="text-small text-default-500">{row.label}</span>
                {rank !== 1 && leader && (
                  <span className="text-tiny text-default-400">
                    #1: {capitalize(leader.playerName)} (
                    {leader[row.key].toLocaleString()})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-medium font-bold">
                  {totals[row.key].toLocaleString()}
                </span>
                <Tooltip
                  content={
                    <div className="p-1 flex flex-col gap-1 min-w-[160px]">
                      <p className="text-tiny font-bold border-b border-default-100 pb-1">
                        {row.label}
                      </p>
                      {leaderboard.map((entry, idx) => {
                        const isCurrent = entry.playerId === currentPlayerId;
                        return (
                          <div
                            key={entry.playerId}
                            className={`flex items-center justify-between gap-4 text-tiny ${
                              isCurrent
                                ? "font-bold text-primary"
                                : "text-default-500"
                            }`}
                          >
                            <span>
                              {idx + 1}. {capitalize(entry.playerName)}
                            </span>
                            <span>{entry[row.key].toLocaleString()}</span>
                          </div>
                        );
                      })}
                    </div>
                  }
                >
                  <Chip
                    size="sm"
                    variant="flat"
                    color={rank === 1 ? "success" : "default"}
                    className="h-5 text-tiny cursor-default"
                  >
                    #{rank}
                  </Chip>
                </Tooltip>
              </div>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
