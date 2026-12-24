"use client";

import React from "react";
import Link from "next/link";
import { Card, CardBody, Chip } from "@heroui/react";
import { FiArrowUpRight } from "react-icons/fi";
import { Game } from "@/types";
import { PlayerKillStealStat } from "@/services/statService/types";
import { capitalize } from "@/utils/stringUtils";
import {
  computePeriodTrends,
  computeSessionHighlights,
  computeTeamsInPeriod,
  SessionHighlight,
} from "./home.utils";

interface SessionRecapCardProps {
  games: Game[];
  playerId: string;
  killStealStats: PlayerKillStealStat[];
  viewType: "session" | "weekly" | "monthly";
  periodLabel: string;
}

function HighlightTile({
  label,
  highlight,
  accentClass,
}: {
  label: string;
  highlight: SessionHighlight | null;
  accentClass: string;
}) {
  return (
    <div className="rounded-xl bg-content2/50 border border-divider/60 p-3.5 flex flex-col justify-between gap-2">
      <div className={`text-xs font-semibold ${accentClass}`}>{label}</div>
      {highlight ? (
        <div className="flex items-baseline justify-between gap-2">
          <Link
            href={`/player/${highlight.playerId}`}
            className="font-bold text-base text-foreground hover:text-primary transition-colors truncate"
          >
            {capitalize(highlight.playerName)}
          </Link>
          <span className="text-xs font-medium text-default-500 whitespace-nowrap">
            {highlight.valueLabel}
          </span>
        </div>
      ) : (
        <div className="text-xs text-default-400">N/A</div>
      )}
    </div>
  );
}

export function SessionRecapCard({
  games,
  playerId,
  killStealStats,
  viewType,
  periodLabel,
}: SessionRecapCardProps) {
  const teams = computeTeamsInPeriod(games);
  const myTrends = computePeriodTrends(games, playerId);
  const highlights = computeSessionHighlights(games, killStealStats, playerId);

  const totalGames = games.length;
  const totalWins = games.filter((g) => g.isWin).length;
  const squadWinRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;

  const title =
    viewType === "session"
      ? "Last Session Recap"
      : viewType === "weekly"
        ? "Weekly Recap"
        : "Monthly Recap";

  return (
    <Card isBlurred className="w-full bg-background/60 dark:bg-default-100/50 border border-content3">
      <CardBody className="p-5 flex flex-col gap-5">
        {/* Top Row: Title + Team Pills | Squad Record | Your Session Avg */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight">{title}</h2>
              {teams.map((team) => (
                <Chip
                  key={team.teamId}
                  as={Link}
                  href={`/team/${team.teamId}`}
                  size="sm"
                  variant="flat"
                  color="secondary"
                  classNames={{
                    content: "flex items-center gap-1 font-medium",
                  }}
                  className="hover:opacity-80 transition-opacity"
                >
                  <span>{capitalize(team.teamName)}</span>
                  <FiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </Chip>
              ))}
            </div>
            <div className="text-xs text-default-500">{periodLabel}</div>
          </div>

          <div className="flex flex-wrap items-center gap-6 lg:gap-8">
            <div className="flex flex-col lg:items-end">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-default-400">
                Squad Record
              </span>
              <div className="text-lg font-extrabold text-success">
                {totalGames} {totalGames === 1 ? "Game" : "Games"} · {totalWins}{" "}
                {totalWins === 1 ? "Win" : "Wins"} ({squadWinRate}%)
              </div>
            </div>

            <div className="hidden sm:block h-8 w-px bg-divider" />

            <div className="flex flex-col lg:items-end">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-default-400">
                Your Session Avg (K / A / DMG)
              </span>
              <div className="text-lg font-extrabold tracking-tight">
                {myTrends.avgKills.toFixed(1)} / {myTrends.avgAssists.toFixed(1)} /{" "}
                {Math.round(myTrends.avgDamage).toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: 4 Squad Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <HighlightTile
            label="Damage Leader"
            highlight={highlights.damageLeader}
            accentClass="text-warning"
          />
          <HighlightTile
            label="Kill Leader"
            highlight={highlights.killLeader}
            accentClass="text-primary"
          />
          <HighlightTile
            label="Medic"
            highlight={highlights.medicLeader}
            accentClass="text-success"
          />
          <HighlightTile
            label="Kill Stealer"
            highlight={highlights.killStealer}
            accentClass="text-secondary"
          />
        </div>
      </CardBody>
    </Card>
  );
}
