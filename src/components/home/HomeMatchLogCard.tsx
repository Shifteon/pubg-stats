"use client";

import React, { useState } from "react";
import { Card, CardHeader, CardBody, Chip, useDisclosure } from "@heroui/react";
import { Game } from "@/types";
import GameModal from "@/components/game/GameModal";
import { capitalize } from "@/utils/stringUtils";

interface HomeMatchLogCardProps {
  games: Game[];
  playerId: string;
}

const ptTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function HomeMatchLogCard({ games, playerId }: HomeMatchLogCardProps) {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const handleGameClick = (game: Game) => {
    setSelectedGame(game);
    onOpen();
  };

  return (
    <Card isBlurred className="w-full h-full bg-background/60 dark:bg-default-100/50 border border-content3 flex flex-col">
      <CardHeader className="px-5 pt-4 pb-3 border-b border-divider flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="font-bold text-base">Match Log</span>
          <Chip size="sm" color="primary" variant="flat">
            {games.length} {games.length === 1 ? "game" : "games"}
          </Chip>
        </div>
        <span className="text-xs text-default-400">Click any match for scoreboard</span>
      </CardHeader>

      <CardBody className="p-0 overflow-y-auto max-h-[340px]">
        {games.length === 0 ? (
          <div className="p-6 text-center text-sm text-default-400">
            No matches found in this period.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-divider">
            {games.map((game) => {
              const myStats = game.stats.find((s) => s.playerId === playerId);
              const timeStr = game.playedAt
                ? ptTimeFormatter.format(new Date(game.playedAt))
                : "Unknown time";

              return (
                <button
                  type="button"
                  key={game.id}
                  onClick={() => handleGameClick(game)}
                  className="w-full text-left px-5 py-3.5 hover:bg-default-100/50 transition-colors flex justify-between items-center gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Chip
                      size="sm"
                      color={game.isWin ? "success" : "danger"}
                      variant="flat"
                      classNames={{
                        base: "min-w-[76px] justify-center",
                        content: "text-center font-bold uppercase text-[11px] px-0",
                      }}
                    >
                      {game.isWin ? "Victory" : "Defeat"}
                    </Chip>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">
                        {game.teamName ? capitalize(game.teamName) : "Squad"} ·{" "}
                        <span className="text-default-500 font-normal uppercase text-xs">
                          {game.matchType}
                        </span>
                      </div>
                      <div className="text-xs text-default-400 truncate">{timeStr}</div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-bold text-sm">
                      {myStats?.kills ?? 0} K · {myStats?.assists ?? 0} A
                    </div>
                    <div className="text-xs text-default-500">
                      {Math.round(myStats?.damage ?? 0).toLocaleString()} DMG
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardBody>

      <GameModal isOpen={isOpen} onOpenChange={onOpenChange} game={selectedGame} />
    </Card>
  );
}
