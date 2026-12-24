"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Avatar, Card, CardBody, CardHeader, Tooltip } from "@heroui/react";
import { Game } from "@/types";
import { AVATAR_SRC_MAP } from "@/constants";
import { capitalize } from "@/utils/stringUtils";
import { getHeadToHead } from "@/components/dashboard/Dashboard.utils";
import ButterflyBarChart from "@/components/charts/butterflyBarChart";

export interface HeadToHeadPlayer {
  id: string;
  name: string;
  color?: string;
}

interface SharedHeadToHeadCardProps {
  periodGames: Game[];
  players: HeadToHeadPlayer[];
  initialPlayerId?: string;
}

export function SharedHeadToHeadCard({
  periodGames,
  players,
  initialPlayerId,
}: SharedHeadToHeadCardProps) {
  const [focusedPlayerId, setFocusedPlayerId] = useState<string>(
    initialPlayerId || players[0]?.id || "",
  );

  useEffect(() => {
    const isValid = players.some((p) => p.id === focusedPlayerId);
    if (!isValid && players.length > 0) {
      const preferred =
        initialPlayerId && players.some((p) => p.id === initialPlayerId)
          ? initialPlayerId
          : players[0].id;
      setFocusedPlayerId(preferred);
    }
  }, [players, focusedPlayerId, initialPlayerId]);

  const playerMap = useMemo(() => {
    const map = new Map<string, HeadToHeadPlayer>();
    for (const p of players) {
      map.set(p.id, p);
    }
    return map;
  }, [players]);

  const data = useMemo(
    () => getHeadToHead(periodGames, focusedPlayerId),
    [periodGames, focusedPlayerId],
  );

  const focusedPlayer = playerMap.get(focusedPlayerId);
  const focusedName = focusedPlayer ? capitalize(focusedPlayer.name) : "You";
  const focusedColor = focusedPlayer?.color || "hsl(var(--heroui-primary))";

  const killsData = useMemo(
    () =>
      data.teammates.map((t) => ({
        leftLabel: focusedName,
        leftValue: data.player.avgKills,
        rightLabel: capitalize(t.name),
        rightValue: t.avgKills,
        leftColor: focusedColor,
        rightColor: playerMap.get(t.id)?.color || "hsl(var(--heroui-warning))",
      })),
    [data, focusedName, focusedColor, playerMap],
  );

  const damageData = useMemo(
    () =>
      data.teammates.map((t) => ({
        leftLabel: focusedName,
        leftValue: data.player.avgDamage,
        rightLabel: capitalize(t.name),
        rightValue: t.avgDamage,
        leftColor: focusedColor,
        rightColor: playerMap.get(t.id)?.color || "hsl(var(--heroui-warning))",
      })),
    [data, focusedName, focusedColor, playerMap],
  );

  if (periodGames.length === 0 || players.length === 0) {
    return (
      <Card
        isBlurred
        className="w-full h-full bg-background/60 dark:bg-default-100/50 border border-content3 flex flex-col min-h-[300px]"
      >
        <CardHeader className="font-bold text-sm pb-2 border-b border-divider text-primary">
          Head to Head
        </CardHeader>
        <CardBody className="flex items-center justify-center text-xs text-default-400">
          No shared games recorded in this period.
        </CardBody>
      </Card>
    );
  }

  return (
    <Card
      isBlurred
      className="w-full h-full bg-background/60 dark:bg-default-100/50 border border-content3 flex flex-col"
    >
      <CardHeader className="font-bold text-sm pb-2 text-primary shrink-0 flex justify-between items-center gap-2">
        <span>Head to Head</span>

        <div className="flex gap-2">
          {players.map((player) => {
            const isFocused = player.id === focusedPlayerId;
            return (
              <Tooltip
                key={player.id}
                content={`Focus: ${capitalize(player.name)}`}
                placement="bottom"
              >
                <Avatar
                  src={AVATAR_SRC_MAP[player.name.toLowerCase()]?.src}
                  name={capitalize(player.name).charAt(0)}
                  size="sm"
                  isBordered={isFocused}
                  color={isFocused ? "primary" : "default"}
                  className={`cursor-pointer transition-transform hover:scale-110 ${
                    !isFocused ? "opacity-60 grayscale" : ""
                  }`}
                  onClick={() => setFocusedPlayerId(player.id)}
                />
              </Tooltip>
            );
          })}
        </div>
      </CardHeader>

      <CardBody className="p-0 overflow-y-auto max-h-[380px] flex flex-col">
        <div className="p-4">
          {data.teammates.length === 0 ? (
            <div className="flex items-center justify-center h-full text-xs text-default-400">
              No shared games found with teammates in this period.
            </div>
          ) : (
            <div className="flex flex-col gap-6 w-full">
              <div className="w-full">
                <h4 className="text-center font-bold text-sm text-default-600 mb-2">
                  Average Kills
                </h4>
                <ButterflyBarChart data={killsData} />
              </div>

              <div className="w-full border-t border-divider pt-4">
                <h4 className="text-center font-bold text-sm text-default-600 mb-2">
                  Average Damage
                </h4>
                <ButterflyBarChart data={damageData} />
              </div>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
