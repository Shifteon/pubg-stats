"use client";

import { ReactNode, useEffect, useState } from "react";
import { Avatar, Chip, Tab, Tabs } from "@heroui/react";
import { usePathname, useSearchParams } from "next/navigation";
import { AVATAR_SRC_MAP } from "@/constants";
import { PlayerMetadata } from "@/types";
import type { StatTotals } from "@/services/statService/types";

export interface HeaderBestStat {
  label: string;
  formattedValue: string;
  rank: number;
}

interface PlayerStatsViewProps {
  player: PlayerMetadata;
  totals: StatTotals;
  bestStat: HeaderBestStat;
  mostPlayedTeam: string;
  currentStreak: number;
  overviewTab: ReactNode;
  graphsTab: ReactNode;
  activityTab: ReactNode;
  milestonesTab: ReactNode;
}

const VALID_TABS = new Set(["overview", "graphs", "activity", "milestones"]);

export default function PlayerStatsView({
  player,
  totals,
  bestStat,
  mostPlayedTeam,
  currentStreak,
  overviewTab,
  graphsTab,
  activityTab,
  milestonesTab,
}: PlayerStatsViewProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab") ?? "overview";
  const [selectedTab, setSelectedTab] = useState<string>(() =>
    VALID_TABS.has(tabParam) ? tabParam : "overview",
  );

  useEffect(() => {
    const nextParam = searchParams.get("tab") ?? "overview";
    const resolvedTab = VALID_TABS.has(nextParam) ? nextParam : "overview";
    setSelectedTab((prev) => (prev === resolvedTab ? prev : resolvedTab));
  }, [searchParams]);

  const handleTabChange = (key: React.Key) => {
    const nextTab = String(key);
    setSelectedTab(nextTab);
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === "overview") {
      params.delete("tab");
    } else {
      params.set("tab", nextTab);
    }
    const query = params.toString();
    const nextUrl = query ? `${pathname}?${query}` : pathname;
    window.history.replaceState(null, "", nextUrl);
  };

  const normalizedName = player.name.toLowerCase();
  const avatarSrc = AVATAR_SRC_MAP[normalizedName];
  const losses = totals.gamesPlayed - totals.wins;
  const winRate =
    totals.gamesPlayed > 0 ? (totals.wins / totals.gamesPlayed) * 100 : 0;

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Player Profile Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 p-4 md:p-6 rounded-xl bg-content1/40 border border-default-100">
        {/* Left: Avatar + Name */}
        <div className="flex items-center gap-4">
          <Avatar
            src={avatarSrc?.src}
            name={player.name.charAt(0).toUpperCase()}
            className="w-20 h-20 md:w-24 md:h-24 text-large shrink-0"
          />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold capitalize">
              {player.name}
            </h1>
            {player.designation && (
              <p className="text-medium md:text-lg text-primary font-semibold">
                {player.designation}
              </p>
            )}
          </div>
        </div>

        {/* Middle: Best Stat & Most Played Team */}
        <div className="flex flex-wrap gap-6 md:gap-8">
          <div className="flex flex-col gap-1">
            <span className="text-tiny text-default-400 uppercase font-bold tracking-wider">
              Best Stat (Avg)
            </span>
            <div className="flex items-center gap-2">
              <Chip
                size="sm"
                variant="flat"
                color={bestStat.rank === 1 ? "success" : "default"}
              >
                #{bestStat.rank}
              </Chip>
              <span className="text-medium font-bold">
                {bestStat.label} ({bestStat.formattedValue})
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1 max-w-[240px]">
            <span className="text-tiny text-default-400 uppercase font-bold tracking-wider">
              Most Played Team
            </span>
            <span className="text-medium font-semibold truncate">
              {mostPlayedTeam}
            </span>
          </div>
        </div>

        {/* Right: Record Strip + W/L Bar */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-5 md:gap-6">
            <div className="flex flex-col">
              <span className="text-tiny text-default-400 uppercase font-bold">
                Games
              </span>
              <span className="text-xl font-bold">{totals.gamesPlayed}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-tiny text-default-400 uppercase font-bold">
                Wins
              </span>
              <span className="text-xl font-bold text-success">
                {totals.wins}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-tiny text-default-400 uppercase font-bold">
                Losses
              </span>
              <span className="text-xl font-bold text-danger">{losses}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-tiny text-default-400 uppercase font-bold">
                Win Rate
              </span>
              <span className="text-xl font-bold">{winRate.toFixed(1)}%</span>
            </div>
            <div className="flex flex-col">
              <span className="text-tiny text-default-400 uppercase font-bold">
                Streak
              </span>
              <span
                className={`text-xl font-bold ${
                  currentStreak > 0 ? "text-success" : "text-default-500"
                }`}
              >
                {currentStreak}W
              </span>
            </div>
          </div>

          {/* Win / Loss ratio bar */}
          <div className="w-full h-1.5 rounded-full bg-danger/60 overflow-hidden">
            <div
              className="h-full bg-success transition-all"
              style={{ width: `${Math.min(100, Math.max(0, winRate))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        aria-label="Player Stats Tabs"
        color="primary"
        selectedKey={selectedTab}
        onSelectionChange={handleTabChange}
        destroyInactiveTabPanel={false}
      >
        <Tab key="overview" title="Overview">
          {overviewTab}
        </Tab>
        <Tab key="graphs" title="Graphs">
          {graphsTab}
        </Tab>
        <Tab key="activity" title="Activity">
          {activityTab}
        </Tab>
        <Tab key="milestones" title="Milestones">
          {milestonesTab}
        </Tab>
      </Tabs>
    </div>
  );
}
