"use client";

import { useState } from "react";
import type { PlayerGameEntry } from "@/services/gameService";
import ActivityHeatmapCard from "./ActivityHeatmapCard";
import MatchLogCard from "./MatchLogCard";
import PlayCadenceCard from "./PlayCadenceCard";

interface ActivityViewProps {
  games: PlayerGameEntry[];
}

export default function ActivityView({ games }: ActivityViewProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <ActivityHeatmapCard
        games={games}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4">
          <PlayCadenceCard games={games} />
        </div>
        <div className="lg:col-span-8">
          <MatchLogCard
            games={games}
            selectedDate={selectedDate}
            onClearDate={() => setSelectedDate(null)}
          />
        </div>
      </div>
    </div>
  );
}
