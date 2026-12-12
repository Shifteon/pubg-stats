"use client";

import { Card, CardBody, CardHeader } from "@heroui/react";
import Link from "next/link";
import { PlayerTeamStats } from "@/types";

interface TopTeamsCardProps {
  teamStats: PlayerTeamStats[];
}

export default function TopTeamsCard({ teamStats }: TopTeamsCardProps) {
  const sortedTeams = [...teamStats].sort(
    (a, b) => b.gamesPlayed - a.gamesPlayed,
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex items-center justify-between pb-2">
        <div className="flex items-baseline gap-2">
          <span className="text-medium font-semibold">Teams</span>
          <span className="text-tiny text-default-400">
            {sortedTeams.length} {sortedTeams.length === 1 ? "Squad" : "Squads"}
          </span>
        </div>
        <Link
          href="?tab=byteam"
          className="text-tiny text-primary font-medium hover:underline"
        >
          View charts →
        </Link>
      </CardHeader>
      <CardBody className="flex flex-col gap-2 pt-1 max-h-[300px] overflow-y-auto">
        {sortedTeams.length === 0 ? (
          <p className="text-small text-default-400">No team data yet.</p>
        ) : (
          sortedTeams.map((team) => (
            <Link
              key={team.teamId}
              href={`/team/${team.teamId}`}
              className="flex items-center justify-between gap-3 py-2 px-2.5 rounded-lg hover:bg-default-100/60 transition-colors border-b border-default-100 last:border-b-0"
            >
              <div className="flex flex-col min-w-0">
                <span className="text-small font-semibold truncate">
                  {team.teamName}
                </span>
                <span className="text-tiny text-default-400">
                  {team.gamesPlayed} Games · {team.wins}W - {team.losses}L
                </span>
              </div>

              <div className="flex flex-col items-end shrink-0">
                <span className="text-small font-bold text-success">
                  {team.winRate.toFixed(1)}% WR
                </span>
                <span className="text-tiny text-default-400">
                  {team.averageKills.toFixed(1)} K ·{" "}
                  {Math.round(team.averageDamage)} Dmg
                </span>
              </div>
            </Link>
          ))
        )}
      </CardBody>
    </Card>
  );
}
