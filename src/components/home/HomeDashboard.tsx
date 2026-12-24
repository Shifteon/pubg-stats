"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, CardHeader, Chip, Tab, Tabs } from "@heroui/react";
import { FiArrowUpRight } from "react-icons/fi";
import { Game, PlayerMetadata } from "@/types";
import { PlayerAverageSummary, PlayerKillStealStat } from "@/services/statService/types";
import { capitalize } from "@/utils/stringUtils";
import { SessionRecapCard } from "./SessionRecapCard";
import { HomeMatchLogCard } from "./HomeMatchLogCard";
import {
  HeadToHeadPlayer,
  SharedHeadToHeadCard,
} from "@/components/dashboard/SharedHeadToHeadCard";
import { HomeCurrentFormCard } from "./HomeCurrentFormCard";
import { ActivityDay, RecentActivityCard } from "./RecentActivityCard";
import { computeSquadLeaderboard, computeTeamsInPeriod } from "./home.utils";

export type HomeViewType = "session" | "weekly" | "monthly";

interface HomeDashboardProps {
  player: PlayerMetadata;
  currentStreak: number;
  viewType: HomeViewType;
  periodLabel: string;
  prevUrl: string | null;
  nextUrl: string | null;
  latestSessionDate: string | null;
  games: Game[];
  killStealStats: PlayerKillStealStat[];
  lifetime: PlayerAverageSummary;
  allPlayersAverages: PlayerAverageSummary[];
  activityDays: ActivityDay[];
}

export function HomeDashboard({
  player,
  currentStreak,
  viewType,
  periodLabel,
  prevUrl,
  nextUrl,
  latestSessionDate,
  games,
  killStealStats,
  lifetime,
  allPlayersAverages,
  activityDays,
}: HomeDashboardProps) {
  const router = useRouter();
  const teamsInPeriod = computeTeamsInPeriod(games);

  const colorById = new Map(
    allPlayersAverages.map((p) => [p.playerId, p.playerColor]),
  );
  const headToHeadPlayers: HeadToHeadPlayer[] = computeSquadLeaderboard(
    games,
    player.id,
  ).map((row) => ({
    id: row.playerId,
    name: row.playerName,
    color: colorById.get(row.playerId),
  }));

  const handleViewChange = (key: React.Key) => {
    const nextView = String(key);
    if (nextView === "session") {
      router.push("/");
    } else {
      router.push(`/?view=${nextView}`);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full px-4 lg:px-8 py-6">
      {/* Top Header & Period Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-content1/70 backdrop-blur-md border border-content3 rounded-xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {capitalize(player.name)}
          </h1>
          {currentStreak > 0 && (
            <Chip color="success" variant="flat" size="sm" className="font-bold">
              {currentStreak} Win Streak
            </Chip>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <Tabs
            selectedKey={viewType}
            onSelectionChange={handleViewChange}
            size="sm"
            color="primary"
            variant="bordered"
          >
            <Tab key="session" title="Last Session" />
            <Tab key="weekly" title="This Week" />
            <Tab key="monthly" title="This Month" />
          </Tabs>

          <div className="flex items-center gap-2">
            <Button
              isIconOnly
              size="sm"
              variant="flat"
              isDisabled={!prevUrl}
              onPress={() => prevUrl && router.push(prevUrl)}
              aria-label="Previous period"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Button>
            <div className="text-sm font-medium min-w-[130px] text-center">
              {periodLabel}
            </div>
            <Button
              isIconOnly
              size="sm"
              variant="flat"
              isDisabled={!nextUrl}
              onPress={() => nextUrl && router.push(nextUrl)}
              aria-label="Next period"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Button>
          </div>

          <Button
            as={Link}
            href={`/player/${player.id}`}
            size="sm"
            variant="flat"
            color="default"
            className="font-medium"
          >
            My Full Profile
          </Button>
        </div>
      </div>

      {games.length === 0 ? (
        <Card isBlurred className="w-full bg-background/60 dark:bg-default-100/50 border border-content3">
          <CardBody className="py-12 px-6 flex flex-col items-center justify-center text-center gap-4">
            <div className="text-lg font-semibold">
              No games played in this {viewType === "weekly" ? "week" : viewType === "monthly" ? "month" : "session"}.
            </div>
            {latestSessionDate && (
              <Button
                as={Link}
                href="/"
                color="primary"
                variant="flat"
                className="font-semibold"
              >
                Jump to Last Session ({latestSessionDate})
              </Button>
            )}
          </CardBody>
        </Card>
      ) : (
        <>
          {/* Hero: Last Session / Period Recap */}
          <SessionRecapCard
            games={games}
            playerId={player.id}
            killStealStats={killStealStats}
            viewType={viewType}
            periodLabel={periodLabel}
          />

          {/* Primary Band: Current Form + Head to Head */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <HomeCurrentFormCard
                games={games}
                player={player}
                lifetime={lifetime}
                viewType={viewType}
              />
            </div>
            <div className="lg:col-span-5">
              <SharedHeadToHeadCard
                periodGames={games}
                players={headToHeadPlayers}
                initialPlayerId={player.id}
              />
            </div>
          </div>

          {/* Secondary Band: Match Log + Teams & Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6">
              <HomeMatchLogCard games={games} playerId={player.id} />
            </div>
            <div className="lg:col-span-6 flex flex-col gap-5">
              <Card isBlurred className="w-full bg-background/60 dark:bg-default-100/50 border border-content3">
                <CardHeader className="px-5 pt-4 pb-3 border-b border-divider flex justify-between items-center">
                  <span className="font-bold text-base">Teams Played With</span>
                  <span className="text-xs text-default-400">In this period</span>
                </CardHeader>
                <CardBody className="p-0 divide-y divide-divider">
                  {teamsInPeriod.map((team) => (
                    <Link
                      key={team.teamId}
                      href={`/team/${team.teamId}`}
                      className="px-5 py-3 hover:bg-default-100/50 transition-colors flex justify-between items-center group"
                    >
                      <span className="font-semibold text-sm group-hover:text-primary transition-colors">
                        {capitalize(team.teamName)}
                      </span>
                      <span className="text-xs font-medium text-default-500 flex items-center gap-1">
                        <span className={team.winRate >= 50 ? "text-success font-bold" : ""}>
                          {team.winRate}% WR
                        </span>
                        <span>·</span>
                        <span>
                          {team.games} {team.games === 1 ? "Game" : "Games"}
                        </span>
                        <FiArrowUpRight className="w-3.5 h-3.5 text-default-400 group-hover:text-primary transition-colors" />
                      </span>
                    </Link>
                  ))}
                </CardBody>
              </Card>

              <RecentActivityCard days={activityDays} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
