"use client";

import {
  Card,
  CardBody,
  CardHeader,
  Chip,
  Tooltip,
  useDisclosure,
} from "@heroui/react";
import { format } from "date-fns";
import { useState } from "react";
import GameModal from "@/components/game/GameModal";
import type { PlayerRecentForm, RecentStatTrend } from "@/services/statService/types";
import { Game } from "@/types";
import { fetchGameDetails } from "../../actions";

interface RecentFormCardProps {
  recentForm: PlayerRecentForm;
  totalGamesPlayed?: number;
}

interface TrendRowProps {
  label: string;
  trend: RecentStatTrend;
  decimals?: number;
}

function TrendRow({ label, trend, decimals = 1 }: TrendRowProps) {
  const formattedDelta = Math.abs(trend.delta).toFixed(decimals);
  const isNeutral = Number(formattedDelta) === 0;
  const isPositive = trend.delta > 0;

  return (
    <div className="flex items-center justify-between text-small">
      <span className="text-default-500">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-semibold">
          {trend.recentAvg.toFixed(decimals)}
        </span>
        <span
          className={`text-tiny font-medium ${
            isNeutral
              ? "text-default-400"
              : isPositive
                ? "text-success"
                : "text-danger"
          }`}
        >
          {isNeutral ? "" : isPositive ? "↑ +" : "↓ -"}
          {formattedDelta} vs avg
        </span>
      </div>
    </div>
  );
}

export default function RecentFormCard({
  recentForm,
  totalGamesPlayed,
}: RecentFormCardProps) {
  const { recentGames, wins, losses, trends } = recentForm;
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [isLoadingGame, setIsLoadingGame] = useState(false);

  const handleGameClick = async (gameId: string, index: number) => {
    setSelectedGame(null);
    setIsLoadingGame(true);
    onOpen();
    try {
      const gameNumber = totalGamesPlayed
        ? totalGamesPlayed - (recentGames.length - 1 - index)
        : index + 1;
      const details = await fetchGameDetails(gameId, gameNumber);
      setSelectedGame(details);
    } finally {
      setIsLoadingGame(false);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex items-center justify-between pb-2">
        <span className="text-medium font-semibold">Recent Form</span>
        <Chip
          size="sm"
          variant="flat"
          color={wins >= losses ? "success" : "danger"}
        >
          {wins}W - {losses}L
        </Chip>
      </CardHeader>
      <CardBody className="flex flex-col justify-between gap-4 pt-1">
        <div className="flex flex-col gap-2">
          <p className="text-tiny text-default-400">
            Last {recentGames.length} Games (Oldest → Latest)
          </p>
          {recentGames.length === 0 ? (
            <p className="text-small text-default-400">No games played yet.</p>
          ) : (
            <div className="grid grid-cols-10 gap-1.5">
              {recentGames.map((game, index) => (
                <Tooltip
                  key={game.gameId}
                  content={
                    <div className="text-tiny p-1">
                      <p className="font-semibold">{game.teamName}</p>
                      <p className="text-default-400">
                        {game.playedAt
                          ? format(new Date(game.playedAt), "MMM d, yyyy")
                          : "Unknown date"}
                      </p>
                      <p>
                        {game.kills} Kills · {game.damage} Dmg
                      </p>
                    </div>
                  }
                >
                  <button
                    type="button"
                    aria-label={`View game ${game.isWin ? "win" : "loss"} vs ${game.teamName}`}
                    onClick={() => handleGameClick(game.gameId, index)}
                    className={`h-7 rounded-md flex items-center justify-center text-tiny font-bold cursor-pointer hover:opacity-80 transition-opacity ${
                      game.isWin
                        ? "bg-success/20 text-success border border-success/30"
                        : "bg-danger/20 text-danger border border-danger/30"
                    }`}
                  >
                    {game.isWin ? "W" : "L"}
                  </button>
                </Tooltip>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-default-100">
          <TrendRow label="Kills (Last 5)" trend={trends.kills} />
          <TrendRow label="Damage (Last 5)" trend={trends.damage} decimals={0} />
          <TrendRow label="Assists (Last 5)" trend={trends.assists} />
        </div>
      </CardBody>

      <GameModal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        game={selectedGame}
        isLoading={isLoadingGame}
      />
    </Card>
  );
}
