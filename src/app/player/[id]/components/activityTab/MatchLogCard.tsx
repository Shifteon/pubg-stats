"use client";

import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Chip,
  Select,
  SelectItem,
  useDisclosure,
} from "@heroui/react";
import { format } from "date-fns";
import { useMemo, useState } from "react";
import GameModal from "@/components/game/GameModal";
import type { PlayerGameEntry } from "@/services/gameService";
import { Game } from "@/types";
import { fetchGameDetails } from "../../actions";

interface MatchLogCardProps {
  games: PlayerGameEntry[];
  selectedDate: string | null;
  onClearDate: () => void;
}

type OutcomeFilter = "all" | "wins" | "losses";

const PAGE_SIZE = 25;

export default function MatchLogCard({
  games,
  selectedDate,
  onClearDate,
}: MatchLogCardProps) {
  const [outcome, setOutcome] = useState<OutcomeFilter>("all");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [isLoadingGame, setIsLoadingGame] = useState(false);

  const gameNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    games.forEach((g, idx) => {
      map.set(g.gameId, idx + 1);
    });
    return map;
  }, [games]);

  const teamOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of games) {
      if (!map.has(g.teamId)) {
        map.set(g.teamId, g.teamName);
      }
    }
    return [
      { id: "all", name: "All Teams" },
      ...Array.from(map.entries()).map(([id, name]) => ({ id, name })),
    ];
  }, [games]);

  const filteredGames = useMemo(() => {
    // History is chronological (oldest -> newest); reverse for newest first
    const reversed = [...games].reverse();

    return reversed.filter((game) => {
      if (outcome === "wins" && !game.isWin) return false;
      if (outcome === "losses" && game.isWin) return false;
      if (teamFilter !== "all" && game.teamId !== teamFilter) return false;
      if (selectedDate) {
        if (!game.playedAt) return false;
        const dateKey = format(new Date(game.playedAt), "yyyy-MM-dd");
        if (dateKey !== selectedDate) return false;
      }
      return true;
    });
  }, [games, outcome, teamFilter, selectedDate]);

  const visibleGames = filteredGames.slice(0, visibleCount);
  const hasMore = visibleCount < filteredGames.length;

  const handleOutcomeChange = (next: OutcomeFilter) => {
    setOutcome(next);
    setVisibleCount(PAGE_SIZE);
  };

  const handleGameClick = async (gameId: string) => {
    setSelectedGame(null);
    setIsLoadingGame(true);
    onOpen();
    try {
      const gameNumber = gameNumberMap.get(gameId) ?? 1;
      const details = await fetchGameDetails(gameId, gameNumber);
      setSelectedGame(details);
    } finally {
      setIsLoadingGame(false);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-default-100">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-medium font-semibold">Match Log</span>
          <Chip size="sm" variant="flat">
            {filteredGames.length} games
          </Chip>
          {selectedDate && (
            <Chip
              size="sm"
              color="primary"
              variant="flat"
              onClose={onClearDate}
            >
              {format(new Date(`${selectedDate}T12:00:00`), "MMM d, yyyy")}
            </Chip>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            {(["all", "wins", "losses"] as const).map((key) => (
              <Chip
                key={key}
                size="sm"
                variant={outcome === key ? "solid" : "bordered"}
                color={
                  key === "wins"
                    ? "success"
                    : key === "losses"
                      ? "danger"
                      : "primary"
                }
                onClick={() => handleOutcomeChange(key)}
                className="cursor-pointer capitalize"
              >
                {key}
              </Chip>
            ))}
          </div>

          <Select
            aria-label="Filter by team"
            size="sm"
            selectedKeys={[teamFilter]}
            onChange={(e) => {
              setTeamFilter(e.target.value || "all");
              setVisibleCount(PAGE_SIZE);
            }}
            className="w-44"
          >
            {teamOptions.map((t) => (
              <SelectItem key={t.id}>{t.name}</SelectItem>
            ))}
          </Select>
        </div>
      </CardHeader>

      <CardBody className="p-0">
        {visibleGames.length === 0 ? (
          <div className="p-6 text-center text-small text-default-400">
            No matches match the current filters.
          </div>
        ) : (
          <div className="divide-y divide-default-100">
            {visibleGames.map((game) => (
              <button
                type="button"
                key={game.gameId}
                onClick={() => handleGameClick(game.gameId)}
                className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 hover:bg-default-100/50 transition-colors cursor-pointer"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-tiny font-bold uppercase ${
                        game.isWin ? "text-success" : "text-danger"
                      }`}
                    >
                      {game.isWin ? "Victory" : "Defeat"}
                    </span>
                    <Chip size="sm" variant="flat" className="h-5 text-[11px] capitalize">
                      {game.matchType}
                    </Chip>
                    <span className="text-tiny text-default-400">
                      {game.playedAt
                        ? format(new Date(game.playedAt), "MMM d, yyyy · h:mm a")
                        : "Date unknown"}
                    </span>
                  </div>
                  <p className="text-small font-medium truncate">
                    {game.teamName}
                  </p>
                </div>

                <div className="flex flex-col items-end shrink-0 tabular-nums">
                  <span className="text-small font-bold">
                    {game.kills} K · {game.assists} A
                  </span>
                  <span className="text-tiny text-default-400">
                    {game.damage.toLocaleString()} DMG
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="p-3 flex justify-center border-t border-default-100">
            <Button
              size="sm"
              variant="flat"
              onPress={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            >
              Show more ({filteredGames.length - visibleCount} remaining)
            </Button>
          </div>
        )}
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
