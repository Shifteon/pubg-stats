"use client";

import {
  GameRunningAverage,
  GameRunningKillStealing,
  GameRunningWinRate,
  PlayerStatTotals,
  TeamGameStats,
} from "@/services/statService";
import { useState } from "react";
import KillStealingChart from "./killStealingChart";
import KillsVsDamageScatterChart from "./killsVsDamageScatterChart";
import MemberFilter from "./memberFilter";
import PlayerTotalChart from "./playerTotalChart";
import RunningAverageChart from "./runningAverageChart";
import WinRateChart from "./winRateChart";

export interface GraphsViewProps {
  playerTotals: PlayerStatTotals[];
  runningAvgKills: GameRunningAverage[];
  runningAvgDamage: GameRunningAverage[];
  runningWinRate: GameRunningWinRate[];
  runningKillStealing: GameRunningKillStealing[];
  teamStatsByGame: TeamGameStats[];
}

export default function GraphsView({
  playerTotals,
  runningAvgKills,
  runningAvgDamage,
  runningWinRate,
  runningKillStealing,
  teamStatsByGame,
}: GraphsViewProps) {
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(() =>
    playerTotals.map((p) => p.playerId),
  );

  const members = playerTotals.map((p) => ({
    id: p.playerId,
    name: p.playerName,
    color: p.playerColor,
  }));

  return (
    <>
      <MemberFilter
        members={members}
        selectedIds={selectedMemberIds}
        onChange={setSelectedMemberIds}
      />
      <div className="lg:grid lg:grid-cols-2 lg:gap-4 mt-4 flex gap-2 flex-col">
        <WinRateChart data={runningWinRate} />
        {playerTotals.length > 2 && (
          <KillStealingChart
            data={runningKillStealing}
            players={playerTotals}
            selectedMemberIds={selectedMemberIds}
          />
        )}
        <RunningAverageChart
          title="Average Kills"
          data={runningAvgKills}
          players={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <RunningAverageChart
          title="Average Damage"
          data={runningAvgDamage}
          players={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <PlayerTotalChart
          title="Total Kills"
          stat="kills"
          totals={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <PlayerTotalChart
          title="Total Damage"
          stat="damage"
          totals={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <PlayerTotalChart
          title="Total Assists"
          stat="assists"
          totals={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <PlayerTotalChart
          title="Total Rescues"
          stat="rescues"
          totals={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <PlayerTotalChart
          title="Total Recalls"
          stat="recalls"
          totals={playerTotals}
          selectedMemberIds={selectedMemberIds}
        />
        <div className="lg:col-span-2">
          <KillsVsDamageScatterChart
            games={teamStatsByGame}
            players={playerTotals}
            selectedMemberIds={selectedMemberIds}
          />
        </div>
      </div>
    </>
  );
}
