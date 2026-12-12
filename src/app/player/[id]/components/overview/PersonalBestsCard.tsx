"use client";

import { Card, CardBody, CardHeader } from "@heroui/react";
import { format } from "date-fns";
import type {
  PersonalBestEntry,
  PlayerPersonalBests,
  PlayerWinStreaks,
} from "@/services/statService/types";

interface PersonalBestsCardProps {
  personalBests: PlayerPersonalBests;
  streaks: PlayerWinStreaks;
}

function formatBestContext(entry: PersonalBestEntry | null): string {
  if (!entry) return "No games yet";
  const mode = entry.matchType === "duo" ? "vs Duo" : "vs Squad";
  const dateStr = entry.playedAt
    ? format(new Date(entry.playedAt), "MMM d")
    : entry.teamName;
  return `${mode} · ${dateStr}`;
}

export default function PersonalBestsCard({
  personalBests,
  streaks,
}: PersonalBestsCardProps) {
  const highlights = [
    {
      label: "Most Kills",
      value: personalBests.kills ? `${personalBests.kills.value} Kills` : "—",
      subtext: formatBestContext(personalBests.kills),
    },
    {
      label: "Highest Damage",
      value: personalBests.damage
        ? personalBests.damage.value.toLocaleString()
        : "—",
      subtext: formatBestContext(personalBests.damage),
    },
    {
      label: "Most Assists",
      value: personalBests.assists
        ? `${personalBests.assists.value} Assists`
        : "—",
      subtext: formatBestContext(personalBests.assists),
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader className="flex items-center justify-between pb-2">
        <span className="text-medium font-semibold">Personal Bests</span>
        <span className="text-tiny text-default-400">Career Highs</span>
      </CardHeader>
      <CardBody className="grid grid-cols-2 gap-3 pt-1">
        {highlights.map((item) => (
          <div
            key={item.label}
            className="flex flex-col justify-between p-3 rounded-lg bg-default-100/50"
          >
            <span className="text-tiny text-default-500">{item.label}</span>
            <span className="text-xl font-bold mt-1">{item.value}</span>
            <span className="text-tiny text-default-400 mt-1 truncate">
              {item.subtext}
            </span>
          </div>
        ))}

        <div className="flex flex-col justify-between p-3 rounded-lg bg-default-100/50">
          <span className="text-tiny text-default-500">Win Streak</span>
          <span className="text-xl font-bold text-success mt-1">
            {streaks.bestWinStreak}W Best
          </span>
          <span className="text-tiny text-default-400 mt-1">
            {streaks.currentStreak}W Current
          </span>
        </div>
      </CardBody>
    </Card>
  );
}
