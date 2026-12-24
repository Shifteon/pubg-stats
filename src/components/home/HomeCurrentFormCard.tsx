"use client";

import React, { useMemo } from "react";
import { Card, CardHeader, CardBody } from "@heroui/react";
import { Game, PlayerMetadata } from "@/types";
import { PlayerAverageSummary } from "@/services/statService/types";
import DivergingBarChart, { DivergingBarItem } from "@/components/charts/divergingBarChart";
import { computePeriodTrends } from "./home.utils";

interface HomeCurrentFormCardProps {
  games: Game[];
  player: PlayerMetadata;
  lifetime: PlayerAverageSummary;
  viewType: "session" | "weekly" | "monthly";
}

export function HomeCurrentFormCard({
  games,
  player,
  lifetime,
  viewType,
}: HomeCurrentFormCardProps) {
  const trends = useMemo(() => computePeriodTrends(games, player.id), [games, player.id]);
  const periodLabel =
    viewType === "session" ? "This Session" : viewType === "weekly" ? "This Week" : "This Month";

  const items: DivergingBarItem[] = useMemo(
    () => [
      {
        label: "Avg Kills",
        value: trends.avgKills,
        baseline: lifetime.kills,
        displayValue: trends.avgKills.toFixed(1),
        displayBaseline: lifetime.kills.toFixed(1),
      },
      {
        label: "Avg Damage",
        value: trends.avgDamage,
        baseline: lifetime.damage,
        displayValue: Math.round(trends.avgDamage).toString(),
        displayBaseline: Math.round(lifetime.damage).toString(),
      },
      {
        label: "Win Rate",
        value: trends.winRate,
        baseline: lifetime.winRate,
        displayValue: `${Math.round(trends.winRate)}%`,
        displayBaseline: `${Math.round(lifetime.winRate)}%`,
      },
      {
        label: "Avg Assists",
        value: trends.avgAssists,
        baseline: lifetime.assists,
        displayValue: trends.avgAssists.toFixed(1),
        displayBaseline: lifetime.assists.toFixed(1),
      },
      {
        label: "Avg Rescues",
        value: trends.avgRescues,
        baseline: lifetime.rescues,
        displayValue: trends.avgRescues.toFixed(1),
        displayBaseline: lifetime.rescues.toFixed(1),
      },
      {
        label: "Avg Recalls",
        value: trends.avgRecalls,
        baseline: lifetime.recalls,
        displayValue: trends.avgRecalls.toFixed(1),
        displayBaseline: lifetime.recalls.toFixed(1),
      },
    ],
    [trends, lifetime],
  );

  return (
    <Card isBlurred className="w-full h-full bg-background/60 dark:bg-default-100/50 border border-content3">
      <CardHeader className="px-5 pt-4 pb-3 border-b border-divider flex flex-col items-start gap-0.5">
        <div className="font-bold text-base">Current Form vs. Lifetime</div>
        <div className="text-xs text-default-400">
          {periodLabel} averages compared to your career baseline
        </div>
      </CardHeader>

      <CardBody className="p-5 flex flex-col justify-center">
        {games.length === 0 ? (
          <div className="py-10 text-center text-sm text-default-400">
            No games played in this period.
          </div>
        ) : (
          <DivergingBarChart data={items} baselineLabel="Lifetime" />
        )}
      </CardBody>
    </Card>
  );
}
