"use client";

import { Card, CardBody, CardHeader, Tooltip } from "@heroui/react";
import { useMemo } from "react";
import type { PlayerGameEntry } from "@/services/gameService";

interface PlayCadenceCardProps {
  games: PlayerGameEntry[];
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface DayBucket {
  day: string;
  games: number;
  wins: number;
  winRate: number;
}

export default function PlayCadenceCard({ games }: PlayCadenceCardProps) {
  const { buckets, maxGames, datedCount, busiestDay } = useMemo(() => {
    const counts = DAY_NAMES.map((day) => ({
      day,
      games: 0,
      wins: 0,
      winRate: 0,
    }));

    let dated = 0;
    for (const game of games) {
      if (!game.playedAt) continue;
      dated += 1;
      const dayIdx = new Date(game.playedAt).getDay();
      counts[dayIdx].games += 1;
      if (game.isWin) counts[dayIdx].wins += 1;
    }

    let max = 0;
    let best: DayBucket | null = null;
    for (const bucket of counts) {
      bucket.winRate =
        bucket.games > 0 ? (bucket.wins / bucket.games) * 100 : 0;
      if (bucket.games > max) {
        max = bucket.games;
        best = bucket;
      }
    }

    return {
      buckets: counts,
      maxGames: max,
      datedCount: dated,
      busiestDay: best,
    };
  }, [games]);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col items-start pb-2">
        <div className="flex items-center justify-between w-full">
          <span className="text-medium font-semibold">Play Cadence</span>
          {busiestDay && busiestDay.games > 0 && (
            <span className="text-tiny text-primary font-medium">
              Peak: {busiestDay.day}
            </span>
          )}
        </div>
        <span className="text-tiny text-default-400">
          Games &amp; win rate by day of week ({datedCount} dated games)
        </span>
      </CardHeader>
      <CardBody className="flex flex-col justify-end gap-3 pt-2">
        {datedCount === 0 ? (
          <p className="text-small text-default-400">No dated games yet.</p>
        ) : (
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {buckets.map((bucket) => {
              const heightPct =
                maxGames > 0 ? Math.max(6, (bucket.games / maxGames) * 100) : 0;
              return (
                <Tooltip
                  key={bucket.day}
                  content={
                    <div className="text-tiny p-0.5">
                      <p className="font-semibold">{bucket.day}</p>
                      <p>
                        {bucket.games} games ({bucket.wins}W -{" "}
                        {bucket.games - bucket.wins}L)
                      </p>
                      <p className="text-default-400">
                        {bucket.winRate.toFixed(1)}% WR
                      </p>
                    </div>
                  }
                >
                  <div className="flex flex-col items-center gap-1.5 h-full justify-end cursor-default">
                    <span className="text-[10px] text-default-400 tabular-nums">
                      {bucket.games}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-md bg-primary/80 hover:bg-primary transition-all"
                        style={{
                          height: bucket.games > 0 ? `${heightPct}%` : "2px",
                          opacity: bucket.games > 0 ? 1 : 0.2,
                        }}
                      />
                    </div>
                    <span className="text-tiny text-default-500 font-medium">
                      {bucket.day}
                    </span>
                  </div>
                </Tooltip>
              );
            })}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
