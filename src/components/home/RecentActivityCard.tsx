"use client";

import React from "react";
import { Card, CardHeader, CardBody, Tooltip } from "@heroui/react";

export interface ActivityDay {
  dateStr: string;
  label: string;
  games: number;
  wins: number;
}

interface RecentActivityCardProps {
  days: ActivityDay[];
}

export function RecentActivityCard({ days }: RecentActivityCardProps) {
  return (
    <Card isBlurred className="w-full bg-background/60 dark:bg-default-100/50 border border-content3">
      <CardHeader className="px-5 pt-4 pb-2 flex justify-between items-center">
        <div>
          <div className="font-bold text-base">Activity</div>
          <div className="text-xs text-default-400">Last 14 days (PT)</div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-default-400">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-success inline-block" /> Win
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" /> Played
          </span>
        </div>
      </CardHeader>

      <CardBody className="px-5 pb-5 pt-2">
        <div className="grid grid-cols-7 gap-2">
          {days.map((day) => {
            const colorClass =
              day.wins > 0
                ? "bg-success/80 border-success/40"
                : day.games > 0
                  ? "bg-primary/70 border-primary/40"
                  : "bg-default-200/50 dark:bg-default-100/40 border-divider/40";

            return (
              <Tooltip
                key={day.dateStr}
                content={`${day.label}: ${day.games} ${day.games === 1 ? "game" : "games"}, ${day.wins} ${day.wins === 1 ? "win" : "wins"}`}
              >
                <div
                  className={`h-7 rounded-md border ${colorClass} transition-opacity hover:opacity-85 cursor-default`}
                />
              </Tooltip>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}
