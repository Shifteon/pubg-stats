"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardBody, Tabs, Tab } from "@heroui/react";
import { Game } from "@/types";
import { capitalize } from "@/utils/stringUtils";
import { computeSquadLeaderboard } from "./home.utils";

interface SquadLeaderboardCardProps {
  games: Game[];
  playerId: string;
}

export function SquadLeaderboardCard({ games, playerId }: SquadLeaderboardCardProps) {
  const [mode, setMode] = useState<"avg" | "total">("avg");
  const rows = computeSquadLeaderboard(games, playerId);

  const maxDmg = Math.max(...rows.map((r) => (mode === "avg" ? r.damage / r.games : r.damage)), 0);
  const maxRev = Math.max(
    ...rows.map((r) =>
      mode === "avg" ? (r.rescues + r.recalls) / r.games : r.rescues + r.recalls,
    ),
    0,
  );

  return (
    <Card isBlurred className="w-full h-full bg-background/60 dark:bg-default-100/50 border border-content3 flex flex-col">
      <CardHeader className="px-5 pt-4 pb-3 border-b border-divider flex justify-between items-center gap-2">
        <div>
          <div className="font-bold text-base">Squad Head-to-Head</div>
          <div className="text-xs text-default-400">
            {games.length} {games.length === 1 ? "game" : "games"} in period
          </div>
        </div>
        <Tabs
          selectedKey={mode}
          onSelectionChange={(k) => setMode(k === "total" ? "total" : "avg")}
          size="sm"
          variant="bordered"
          color="primary"
        >
          <Tab key="avg" title="Per Game" />
          <Tab key="total" title="Totals" />
        </Tabs>
      </CardHeader>

      <CardBody className="p-4 overflow-x-auto">
        {rows.length === 0 ? (
          <div className="p-6 text-center text-sm text-default-400">
            No squad data for this period.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-default-400 border-b border-divider">
                <th className="text-left pb-2 font-semibold">Player</th>
                <th className="text-right pb-2 font-semibold">GP</th>
                <th className="text-right pb-2 font-semibold">Kills</th>
                <th className="text-right pb-2 font-semibold">DMG</th>
                <th className="text-right pb-2 font-semibold">AST</th>
                <th className="text-right pb-2 font-semibold">REV / REC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider/60">
              {rows.map((row, idx) => {
                const killsVal = mode === "avg" ? (row.kills / row.games).toFixed(1) : row.kills;
                const dmgNum = mode === "avg" ? row.damage / row.games : row.damage;
                const astVal = mode === "avg" ? (row.assists / row.games).toFixed(1) : row.assists;
                const revVal =
                  mode === "avg" ? (row.rescues / row.games).toFixed(1) : row.rescues;
                const recVal =
                  mode === "avg" ? (row.recalls / row.games).toFixed(1) : row.recalls;
                const revSum =
                  mode === "avg"
                    ? (row.rescues + row.recalls) / row.games
                    : row.rescues + row.recalls;

                const isTopDmg = maxDmg > 0 && Math.abs(dmgNum - maxDmg) < 0.01;
                const isTopRev = maxRev > 0 && Math.abs(revSum - maxRev) < 0.01;

                return (
                  <tr
                    key={row.playerId}
                    className={
                      row.isCurrentPlayer ? "bg-primary/10 font-medium" : "hover:bg-default-100/40"
                    }
                  >
                    <td className="py-3 pr-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? "bg-warning/20 text-warning"
                              : row.isCurrentPlayer
                                ? "bg-primary text-primary-foreground"
                                : "bg-default-200/70 text-default-600"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <Link
                          href={`/player/${row.playerId}`}
                          className={`hover:underline truncate ${
                            row.isCurrentPlayer ? "text-primary font-bold" : "text-foreground"
                          }`}
                        >
                          {capitalize(row.playerName)}
                          {row.isCurrentPlayer ? " (You)" : ""}
                        </Link>
                      </div>
                    </td>
                    <td className="py-3 text-right text-default-400">{row.games}</td>
                    <td className="py-3 text-right font-semibold">{killsVal}</td>
                    <td
                      className={`py-3 text-right font-semibold ${
                        isTopDmg ? "text-warning" : ""
                      }`}
                    >
                      {Math.round(dmgNum).toLocaleString()}
                    </td>
                    <td className="py-3 text-right text-default-500">{astVal}</td>
                    <td
                      className={`py-3 text-right font-medium ${
                        isTopRev ? "text-success" : "text-default-500"
                      }`}
                    >
                      {revVal} / {recVal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </CardBody>
    </Card>
  );
}
